package com.example.stock.service;

import com.example.stock.dto.DishAvailabilityDto;
import com.example.stock.dto.OrderItemRequest;
import com.example.stock.dto.OrderRequest;
import com.example.stock.dto.SupplyItemRequest;
import com.example.stock.dto.SupplyRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

// Проверяем maxPortions в /api/dishes на блюде 1 (Фрикадельки в сливочном соусе с грибами).
// Состав на порцию: говядина 150 г, грибы 100 г, сливки 100 мл, лук 50 г.
// @Transactional откатывает все изменения после каждого теста.
@SpringBootTest
@Transactional
class DishMaxPortionsTest {

    private static final long DISH_ID = 1L;
    private static final long BEEF = 1L;
    private static final long MUSHROOMS = 5L;
    private static final long CREAM = 9L;
    private static final long ONION = 6L;

    @Autowired
    private SupplyService supplyService;

    @Autowired
    private DishService dishService;

    @Autowired
    private OrderService orderService;

    @Test
    void maxPortionsIsLimitedByScarcestIngredient() {
        // Говядина 1000 г дает 6 порций, грибы 500 г дают 5, сливки 350 мл дают 3, лук 200 г дает 4.
        // Минимум 3, значит порций 3.
        supplyFreshEnough();

        DishAvailabilityDto dish = dish();

        assertThat(dish.maxPortions()).isEqualTo(3);
        assertThat(dish.available()).isTrue();
    }

    @Test
    void expiredStockDoesNotCountInMaxPortions() {
        // Сливки есть только просроченные. Без свежих сливок блюдо не готовится, порций нет.
        supplyService.create(new SupplyRequest("TEST-MAX-2", LocalDate.now(), List.of(
                new SupplyItemRequest(BEEF, 1000, 10),
                new SupplyItemRequest(MUSHROOMS, 500, 10),
                new SupplyItemRequest(ONION, 200, 10)
        )));
        supplyService.create(new SupplyRequest("TEST-MAX-3", LocalDate.now().minusDays(20), List.of(
                new SupplyItemRequest(CREAM, 350, 10)
        )));

        DishAvailabilityDto dish = dish();

        assertThat(dish.maxPortions()).isZero();
        assertThat(dish.available()).isFalse();
    }

    @Test
    void maxPortionsDropsAfterOrder() {
        supplyFreshEnough();

        orderService.create(new OrderRequest(List.of(new OrderItemRequest(DISH_ID, 1))));

        // После одной порции остаётся 250 мл сливок, это 2 порции.
        assertThat(dish().maxPortions()).isEqualTo(2);
    }

    private void supplyFreshEnough() {
        supplyService.create(new SupplyRequest("TEST-MAX-1", LocalDate.now(), List.of(
                new SupplyItemRequest(BEEF, 1000, 10),
                new SupplyItemRequest(MUSHROOMS, 500, 10),
                new SupplyItemRequest(CREAM, 350, 10),
                new SupplyItemRequest(ONION, 200, 10)
        )));
    }

    private DishAvailabilityDto dish() {
        return dishService.getDishes().stream()
                .filter(dish -> dish.dishId().equals(DISH_ID))
                .findFirst()
                .orElseThrow();
    }
}