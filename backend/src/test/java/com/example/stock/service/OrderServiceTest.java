package com.example.stock.service;

import com.example.stock.domain.Batch;
import com.example.stock.domain.BatchRepository;
import com.example.stock.dto.OrderItemRequest;
import com.example.stock.dto.OrderRequest;
import com.example.stock.dto.OrderResponse;
import com.example.stock.dto.SupplyItemRequest;
import com.example.stock.dto.SupplyRequest;
import com.example.stock.error.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;

// Проверяем заказы: достаточный остаток, FIFO, отказ при нехватке,
// просроченные партии и коды ошибок.
// @Transactional откатывает данные после каждого теста, поэтому тесты не мешают друг другу.
@SpringBootTest
@Transactional
class OrderServiceTest {

    // Блюдо 1 «Фрикадельки в сливочном соусе с грибами» на одну порцию:
    // Говядина 150 г (продукт 1), Грибы 100 г (продукт 5), Сливки 100 мл (продукт 9), Лук 50 г (продукт 6).
    private static final long DISH_ID = 1L;
    private static final long BEEF = 1L;
    private static final long MUSHROOMS = 5L;
    private static final long CREAM = 9L;
    private static final long ONION = 6L;

    @Autowired
    private OrderService orderService;

    @Autowired
    private SupplyService supplyService;

    @Autowired
    private BatchRepository batchRepository;

    @Autowired
    private Clock clock;

    @Test
    void orderWithEnoughStockIsAccepted() {
        supply("T-ORDER-1", today(),
                new SupplyItemRequest(BEEF, 1000, 7),
                new SupplyItemRequest(MUSHROOMS, 1000, 7),
                new SupplyItemRequest(CREAM, 1000, 7),
                new SupplyItemRequest(ONION, 1000, 7));

        OrderResponse response = orderService.create(orderOf(DISH_ID, 2));

        assertThat(response.orderId()).isNotNull();
        assertThat(response.items()).hasSize(1);
        assertThat(response.items().get(0).quantity()).isEqualTo(2);

        // На 2 порции: мяса 300, грибов 200, сливок 200, лука 100.
        assertThat(total(BEEF)).isEqualTo(700);
        assertThat(total(MUSHROOMS)).isEqualTo(800);
        assertThat(total(CREAM)).isEqualTo(800);
        assertThat(total(ONION)).isEqualTo(900);
    }

    @Test
    void fifoTakesBatchExpiringFirstEvenIfSuppliedLater() {
        LocalDate early = today().plusDays(3);
        LocalDate late = today().plusDays(10);

        // Сначала привозим партию с поздним сроком, потом партию с ранним.
        supply("T-FIFO-LATE", today(), new SupplyItemRequest(BEEF, 1000, 10));
        supply("T-FIFO-EARLY", today(), new SupplyItemRequest(BEEF, 200, 3));
        supply("T-FIFO-OTHER", today(),
                new SupplyItemRequest(MUSHROOMS, 1000, 7),
                new SupplyItemRequest(CREAM, 1000, 7),
                new SupplyItemRequest(ONION, 1000, 7));

        // На 2 порции нужно 300 г мяса: 200 г берём из ранней партии, 100 г из поздней.
        orderService.create(orderOf(DISH_ID, 2));

        assertThat(remaining(BEEF, early)).isEqualTo(0);
        assertThat(remaining(BEEF, late)).isEqualTo(900);
    }

    @Test
    void rejectedOrderDoesNotChangeStock() {
        supply("T-SHORT-1", today(),
                new SupplyItemRequest(BEEF, 1000, 7),
                new SupplyItemRequest(MUSHROOMS, 1000, 7),
                new SupplyItemRequest(CREAM, 1000, 7),
                new SupplyItemRequest(ONION, 10, 7)); // лука мало: на 2 порции нужно 100

        ApiException ex = catchThrowableOfType(
                () -> orderService.create(orderOf(DISH_ID, 2)), ApiException.class);

        assertThat(ex).isNotNull();
        assertThat(ex.getCode()).isEqualTo("INSUFFICIENT_INGREDIENTS");

        // Заказ отклонён целиком: даже продукты, которых хватало, не списаны.
        assertThat(total(BEEF)).isEqualTo(1000);
        assertThat(total(MUSHROOMS)).isEqualTo(1000);
        assertThat(total(CREAM)).isEqualTo(1000);
        assertThat(total(ONION)).isEqualTo(10);
    }

    @Test
    void expiredBatchIsNotUsedForOrder() {
        LocalDate expiredDate = today().minusDays(7);
        LocalDate freshDate = today().plusDays(7);

        // Партия просрочена: срок истёк неделю назад.
        supply("T-EXPIRED-1", today().minusDays(10), new SupplyItemRequest(BEEF, 1000, 3));
        // Свежих 100 г мало: на 1 порцию нужно 150 г.
        supply("T-FRESH-1", today(), new SupplyItemRequest(BEEF, 100, 7));

        ApiException ex = catchThrowableOfType(
                () -> orderService.create(orderOf(DISH_ID, 1)), ApiException.class);

        assertThat(ex).isNotNull();
        assertThat(ex.getCode()).isEqualTo("INSUFFICIENT_INGREDIENTS");

        // Просроченные 1000 г не тронуты, свежая партия тоже.
        assertThat(remaining(BEEF, expiredDate)).isEqualTo(1000);
        assertThat(remaining(BEEF, freshDate)).isEqualTo(100);
    }

    @Test
    void orderWithoutStockIsRejectedWithInsufficientIngredients() {
        // Поставок нет, склад пустой. У блюда рецепт есть, поэтому ошибка именно про нехватку продуктов.
        ApiException ex = catchThrowableOfType(
                () -> orderService.create(orderOf(DISH_ID, 1)), ApiException.class);

        assertThat(ex).isNotNull();
        assertThat(ex.getCode()).isEqualTo("INSUFFICIENT_INGREDIENTS");
    }

    @Test
    void unknownDishIsRejectedWithDishNotFound() {
        ApiException ex = catchThrowableOfType(
                () -> orderService.create(orderOf(999L, 1)), ApiException.class);

        assertThat(ex).isNotNull();
        assertThat(ex.getCode()).isEqualTo("DISH_NOT_FOUND");
    }

    private LocalDate today() {
        return LocalDate.now(clock);
    }

    private void supply(String number, LocalDate supplyDate, SupplyItemRequest... items) {
        supplyService.create(new SupplyRequest(number, supplyDate, List.of(items)));
    }

    private OrderRequest orderOf(long dishId, int quantity) {
        return new OrderRequest(List.of(new OrderItemRequest(dishId, quantity)));
    }

    // Сумма остатков продукта по всем партиям.
    private int total(long productId) {
        return batchRepository.findAll().stream()
                .filter(batch -> batch.getProduct().getId() == productId)
                .mapToInt(Batch::getRemainingQuantity)
                .sum();
    }

    // Остаток продукта в партиях с одним сроком годности.
    private int remaining(long productId, LocalDate expiresAt) {
        return batchRepository.findAll().stream()
                .filter(batch -> batch.getProduct().getId() == productId)
                .filter(batch -> batch.getExpiresAt().equals(expiresAt))
                .mapToInt(Batch::getRemainingQuantity)
                .sum();
    }
}