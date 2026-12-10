package com.example.stock.service;

import com.example.stock.domain.Batch;
import com.example.stock.domain.BatchRepository;
import com.example.stock.domain.Dish;
import com.example.stock.domain.DishIngredient;
import com.example.stock.domain.DishIngredientRepository;
import com.example.stock.domain.DishRepository;
import com.example.stock.dto.DishAvailabilityDto;
import com.example.stock.dto.DishAvailabilityDto.MissingIngredient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class DishService {

    private final DishRepository dishRepository;
    private final DishIngredientRepository dishIngredientRepository;
    private final BatchRepository batchRepository;
    private final Clock clock;

    public DishService(DishRepository dishRepository,
                       DishIngredientRepository dishIngredientRepository,
                       BatchRepository batchRepository,
                       Clock clock) {
        this.dishRepository = dishRepository;
        this.dishIngredientRepository = dishIngredientRepository;
        this.batchRepository = batchRepository;
        this.clock = clock;
    }

    // Все блюда с признаком доступности, количеством порций и списком недостающих продуктов.
    @Transactional(readOnly = true)
    public List<DishAvailabilityDto> getDishes() {
        Map<Long, Integer> usable = getUsableQuantities();

        Map<Long, List<DishIngredient>> ingredientsByDish = dishIngredientRepository.findAll().stream()
                .collect(Collectors.groupingBy(ingredient -> ingredient.getDish().getId()));

        return dishRepository.findAll().stream()
                .sorted(Comparator.comparing(Dish::getId))
                .map(dish -> toAvailability(dish, ingredientsByDish.getOrDefault(dish.getId(), List.of()), usable))
                .toList();
    }

    // Стоп-лист: только блюда, которые сейчас нельзя приготовить.
    @Transactional(readOnly = true)
    public List<DishAvailabilityDto> getStopList() {
        return getDishes().stream()
                .filter(dish -> !dish.available())
                .toList();
    }

    // Сколько каждого продукта можно использовать для блюд.
    // Считаем только партии, срок которых ещё не прошёл. Просроченные в подсчёт не попадают.
    private Map<Long, Integer> getUsableQuantities() {
        LocalDate today = LocalDate.now(clock);

        return batchRepository.findAll().stream()
                .filter(batch -> !batch.getExpiresAt().isBefore(today))
                .collect(Collectors.groupingBy(
                        batch -> batch.getProduct().getId(),
                        Collectors.summingInt(Batch::getRemainingQuantity)
                ));
    }

    private DishAvailabilityDto toAvailability(Dish dish,
                                               List<DishIngredient> ingredients,
                                               Map<Long, Integer> usable) {
        // Блюдо без состава готовить нечем. Заказ такое блюдо тоже не примет,
        // поэтому показываем его недоступным, даже если список недостающих пуст.
        if (ingredients.isEmpty()) {
            return new DishAvailabilityDto(dish.getId(), dish.getName(), false, 0, List.of());
        }

        List<MissingIngredient> missing = ingredients.stream()
                .sorted(Comparator.comparing(DishIngredient::getId))
                .filter(ingredient -> usableOf(ingredient, usable) < ingredient.getQuantity())
                .map(ingredient -> new MissingIngredient(
                        ingredient.getProduct().getId(),
                        ingredient.getProduct().getName(),
                        ingredient.getQuantity(),
                        usableOf(ingredient, usable)
                ))
                .toList();

        int maxPortions = calculateMaxPortions(ingredients, usable);

        return new DishAvailabilityDto(
                dish.getId(),
                dish.getName(),
                missing.isEmpty(),
                maxPortions,
                missing
        );
    }

    // Сколько порций можно приготовить. Самый «узкий» ингредиент ограничивает всё блюдо.
    // Пример: на порцию нужно 100 г грибов и 50 г лука, есть 500 г грибов и 120 г лука.
    // Порций будет 2 (лимитирует лук), а не 5.
    private int calculateMaxPortions(List<DishIngredient> ingredients, Map<Long, Integer> usable) {
        int portions = Integer.MAX_VALUE;

        for (DishIngredient ingredient : ingredients) {
            int required = ingredient.getQuantity();
            // Ингредиент с нулевым количеством не ограничивает порции и не даёт делить на ноль.
            if (required <= 0) {
                continue;
            }
            portions = Math.min(portions, usableOf(ingredient, usable) / required);
        }

        // Если все ингредиенты с нулевым количеством, посчитать нельзя. Возвращаем 0.
        return portions == Integer.MAX_VALUE ? 0 : portions;
    }

    private int usableOf(DishIngredient ingredient, Map<Long, Integer> usable) {
        return usable.getOrDefault(ingredient.getProduct().getId(), 0);
    }
}