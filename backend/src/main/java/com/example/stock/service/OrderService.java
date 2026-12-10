package com.example.stock.service;

import com.example.stock.domain.Batch;
import com.example.stock.domain.BatchRepository;
import com.example.stock.domain.CustomerOrder;
import com.example.stock.domain.CustomerOrderRepository;
import com.example.stock.domain.Dish;
import com.example.stock.domain.DishIngredient;
import com.example.stock.domain.DishIngredientRepository;
import com.example.stock.domain.DishRepository;
import com.example.stock.domain.OrderItem;
import com.example.stock.domain.OrderItemRepository;
import com.example.stock.dto.DishAvailabilityDto.MissingIngredient;
import com.example.stock.dto.OrderItemDto;
import com.example.stock.dto.OrderItemRequest;
import com.example.stock.dto.OrderRequest;
import com.example.stock.dto.OrderResponse;
import com.example.stock.error.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;
import java.util.stream.Collectors;

@Service
public class OrderService {

    // Сколько ждать очереди, прежде чем вернуть 503.
    private static final Duration LOCK_WAIT = Duration.ofSeconds(5);

    private final DishRepository dishRepository;
    private final DishIngredientRepository dishIngredientRepository;
    private final BatchRepository batchRepository;
    private final CustomerOrderRepository customerOrderRepository;
    private final OrderItemRepository orderItemRepository;
    private final TransactionTemplate transactionTemplate;
    private final Clock clock;

    // Один замок на весь сервер. Заказы выполняются строго по очереди,
    // иначе два заказа могут одновременно увидеть один и тот же остаток.
    // fair = true: очередь обрабатывается в порядке прихода.
    private final ReentrantLock orderLock = new ReentrantLock(true);

    public OrderService(DishRepository dishRepository,
                        DishIngredientRepository dishIngredientRepository,
                        BatchRepository batchRepository,
                        CustomerOrderRepository customerOrderRepository,
                        OrderItemRepository orderItemRepository,
                        PlatformTransactionManager transactionManager,
                        Clock clock) {
        this.dishRepository = dishRepository;
        this.dishIngredientRepository = dishIngredientRepository;
        this.batchRepository = batchRepository;
        this.customerOrderRepository = customerOrderRepository;
        this.orderItemRepository = orderItemRepository;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
        this.clock = clock;
    }

    // Лок берём до транзакции и отпускаем после её завершения (commit или rollback).
    // Так второй заказ не начнёт чтение, пока первый не записал списание.
    public OrderResponse create(OrderRequest request) {
        acquireLock();
        try {
            return transactionTemplate.execute(status -> placeOrder(request));
        } finally {
            orderLock.unlock();
        }
    }

    private OrderResponse placeOrder(OrderRequest request) {
        List<Long> dishIds = request.items().stream()
                .map(OrderItemRequest::dishId)
                .distinct()
                .toList();

        // Шаг 1. Все блюда должны существовать.
        Map<Long, Dish> dishes = dishRepository.findAllById(dishIds).stream()
                .collect(Collectors.toMap(Dish::getId, dish -> dish));

        List<Long> unknownDishIds = dishIds.stream()
                .filter(id -> !dishes.containsKey(id))
                .toList();
        if (!unknownDishIds.isEmpty()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "DISH_NOT_FOUND",
                    "Некоторых блюд нет в меню",
                    Map.of("dishIds", unknownDishIds)
            );
        }

        // Шаг 2. У каждого блюда должен быть состав, иначе его нечем готовить.
        Map<Long, List<DishIngredient>> ingredientsByDish = dishIngredientRepository.findAll().stream()
                .filter(ingredient -> dishIds.contains(ingredient.getDish().getId()))
                .collect(Collectors.groupingBy(ingredient -> ingredient.getDish().getId()));

        List<Long> dishesWithoutRecipe = dishIds.stream()
                .filter(id -> ingredientsByDish.getOrDefault(id, List.of()).isEmpty())
                .toList();
        if (!dishesWithoutRecipe.isEmpty()) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "DISH_WITHOUT_RECIPE",
                    "У некоторых блюд нет состава, их нельзя заказать",
                    Map.of("dishIds", dishesWithoutRecipe)
            );
        }

        // Шаг 3. Сколько каждого продукта нужно на весь заказ.
        // Одно блюдо может стоять в заказе несколько раз, суммы складываются.
        Map<Long, Integer> needed = new HashMap<>();
        Map<Long, String> productNames = new HashMap<>();

        for (OrderItemRequest item : request.items()) {
            for (DishIngredient ingredient : ingredientsByDish.get(item.dishId())) {
                Long productId = ingredient.getProduct().getId();
                needed.merge(productId, ingredient.getQuantity() * item.quantity(), Integer::sum);
                productNames.put(productId, ingredient.getProduct().getName());
            }
        }

        // Шаг 4. Партии, которые можно использовать: остаток есть и срок не прошёл.
        // Сортировка по сроку нужна для FIFO.
        LocalDate today = LocalDate.now(clock);
        Map<Long, List<Batch>> batchesByProduct = batchRepository.findAll().stream()
                .filter(batch -> batch.getRemainingQuantity() > 0)
                .filter(batch -> !batch.getExpiresAt().isBefore(today))
                .sorted(Comparator.comparing(Batch::getExpiresAt).thenComparing(Batch::getId))
                .collect(Collectors.groupingBy(batch -> batch.getProduct().getId()));

        // Шаг 5. Проверка всего заказа. Если чего-то не хватает, отклоняем целиком.
        List<MissingIngredient> missing = new ArrayList<>();
        for (Map.Entry<Long, Integer> entry : needed.entrySet()) {
            int available = availableOf(batchesByProduct, entry.getKey());
            if (available < entry.getValue()) {
                missing.add(new MissingIngredient(
                        entry.getKey(),
                        productNames.get(entry.getKey()),
                        entry.getValue(),
                        available
                ));
            }
        }
        if (!missing.isEmpty()) {
            missing.sort(Comparator.comparing(MissingIngredient::productId));
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "INSUFFICIENT_INGREDIENTS",
                    "Не хватает продуктов для заказа",
                    missing
            );
        }

        // Шаг 6. Списание по FIFO. Изменения попадут в базу при commit транзакции.
        for (Map.Entry<Long, Integer> entry : needed.entrySet()) {
            int left = entry.getValue();
            for (Batch batch : batchesByProduct.getOrDefault(entry.getKey(), List.of())) {
                if (left == 0) {
                    break;
                }
                int take = Math.min(batch.getRemainingQuantity(), left);
                batch.takeQuantity(take);
                left -= take;
            }
        }

        // Шаг 7. Сохраняем заказ и его строки.
        // Время без долей секунды, как описано в docs/API.md.
        CustomerOrder order = customerOrderRepository.save(
                new CustomerOrder(LocalDateTime.now(clock).truncatedTo(ChronoUnit.SECONDS))
        );

        List<OrderItemDto> items = new ArrayList<>();
        for (OrderItemRequest item : request.items()) {
            Dish dish = dishes.get(item.dishId());
            orderItemRepository.save(new OrderItem(order, dish, item.quantity()));
            items.add(new OrderItemDto(dish.getId(), dish.getName(), item.quantity()));
        }

        return new OrderResponse(order.getId(), items);
    }

    private void acquireLock() {
        boolean locked;
        try {
            locked = orderLock.tryLock(LOCK_WAIT.toMillis(), TimeUnit.MILLISECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw ordersBusy();
        }
        if (!locked) {
            throw ordersBusy();
        }
    }

    private ApiException ordersBusy() {
        return new ApiException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "ORDERS_BUSY",
                "Заказы сейчас обрабатываются, попробуйте через несколько секунд",
                null
        );
    }

    private int availableOf(Map<Long, List<Batch>> batchesByProduct, Long productId) {
        return batchesByProduct.getOrDefault(productId, List.of()).stream()
                .mapToInt(Batch::getRemainingQuantity)
                .sum();
    }
}