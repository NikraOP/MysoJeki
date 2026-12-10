package com.example.stock.service;

import com.example.stock.dto.DishAvailabilityDto;
import com.example.stock.dto.DishAvailabilityDto.MissingIngredient;
import com.example.stock.dto.OrderItemRequest;
import com.example.stock.dto.OrderRequest;
import com.example.stock.dto.SupplyItemRequest;
import com.example.stock.dto.SupplyRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

// Проверяем стоп-лист: блюдо уходит в стоп-лист, когда не хватает продуктов,
// и возвращается после поставки. Также проверяем, что заказ и просрочка
// влияют на стоп-лист так же, как на склад.
// @Transactional откатывает данные после каждого теста.
@SpringBootTest
@Transactional
class StopListTest {

    // Блюдо 1 «Фрикадельки в сливочном соусе с грибами» на одну порцию:
    // Говядина 150 г, Грибы 100 г, Сливки 100 мл, Лук 50 г.
    private static final long DISH_ID = 1L;
    private static final long BEEF = 1L;
    private static final long MUSHROOMS = 5L;
    private static final long CREAM = 9L;
    private static final long ONION = 6L;

    @Autowired
    private DishService dishService;

    @Autowired
    private OrderService orderService;

    @Autowired
    private SupplyService supplyService;

    @Autowired
    private Clock clock;

    @Test
    void dishWithoutStockIsOnStopList() {
        DishAvailabilityDto dish = dishById(dishService.getDishes(), DISH_ID);

        assertThat(dish.available()).isFalse();
        assertThat(dish.missingIngredients()).hasSize(4);
        assertThat(dish.missingIngredients())
                .allMatch(missing -> missing.available() == 0);
        assertThat(isOnStopList(DISH_ID)).isTrue();
    }

    @Test
    void dishLeavesStopListWhenAllIngredientsArrive() {
        supply("T-STOP-OK", today(),
                new SupplyItemRequest(BEEF, 150, 7),
                new SupplyItemRequest(MUSHROOMS, 100, 7),
                new SupplyItemRequest(CREAM, 100, 7),
                new SupplyItemRequest(ONION, 50, 7));

        DishAvailabilityDto dish = dishById(dishService.getDishes(), DISH_ID);

        assertThat(dish.available()).isTrue();
        assertThat(dish.missingIngredients()).isEmpty();
        assertThat(isOnStopList(DISH_ID)).isFalse();
    }

    @Test
    void stopListShowsMissingIngredientWithRequiredAndAvailable() {
        // Говядины 100 г, а нужно 150 г. Остальных продуктов хватает.
        supply("T-STOP-PART", today(),
                new SupplyItemRequest(BEEF, 100, 7),
                new SupplyItemRequest(MUSHROOMS, 100, 7),
                new SupplyItemRequest(CREAM, 100, 7),
                new SupplyItemRequest(ONION, 50, 7));

        DishAvailabilityDto dish = dishById(dishService.getStopList(), DISH_ID);

        assertThat(dish.available()).isFalse();
        assertThat(dish.missingIngredients()).hasSize(1);

        MissingIngredient missing = dish.missingIngredients().get(0);
        assertThat(missing.productId()).isEqualTo(BEEF);
        assertThat(missing.required()).isEqualTo(150);
        assertThat(missing.available()).isEqualTo(100);
    }

    @Test
    void expiredStockDoesNotMakeDishAvailable() {
        // Партии есть, но срок у них прошёл неделю назад.
        supply("T-STOP-OLD", today().minusDays(10),
                new SupplyItemRequest(BEEF, 1000, 3),
                new SupplyItemRequest(MUSHROOMS, 1000, 3),
                new SupplyItemRequest(CREAM, 1000, 3),
                new SupplyItemRequest(ONION, 1000, 3));

        DishAvailabilityDto dish = dishById(dishService.getStopList(), DISH_ID);

        assertThat(dish.available()).isFalse();
        assertThat(dish.missingIngredients())
                .allMatch(missing -> missing.available() == 0);
    }

    @Test
    void dishGoesToStopListAfterLastPortionIsOrdered() {
        // Ровно одна порция.
        supply("T-STOP-LAST", today(),
                new SupplyItemRequest(BEEF, 150, 7),
                new SupplyItemRequest(MUSHROOMS, 100, 7),
                new SupplyItemRequest(CREAM, 100, 7),
                new SupplyItemRequest(ONION, 50, 7));
        assertThat(isOnStopList(DISH_ID)).isFalse();

        orderService.create(new OrderRequest(List.of(new OrderItemRequest(DISH_ID, 1))));

        DishAvailabilityDto dish = dishById(dishService.getStopList(), DISH_ID);
        assertThat(dish.available()).isFalse();
        assertThat(dish.missingIngredients()).hasSize(4);
    }

    @Test
    void dishReturnsFromStopListAfterNewSupply() {
        supply("T-STOP-LAST-2", today(),
                new SupplyItemRequest(BEEF, 150, 7),
                new SupplyItemRequest(MUSHROOMS, 100, 7),
                new SupplyItemRequest(CREAM, 100, 7),
                new SupplyItemRequest(ONION, 50, 7));
        orderService.create(new OrderRequest(List.of(new OrderItemRequest(DISH_ID, 1))));
        assertThat(isOnStopList(DISH_ID)).isTrue();

        // Новая поставка на ту же порцию.
        supply("T-STOP-AGAIN", today(),
                new SupplyItemRequest(BEEF, 150, 7),
                new SupplyItemRequest(MUSHROOMS, 100, 7),
                new SupplyItemRequest(CREAM, 100, 7),
                new SupplyItemRequest(ONION, 50, 7));

        assertThat(isOnStopList(DISH_ID)).isFalse();
        assertThat(dishById(dishService.getDishes(), DISH_ID).available()).isTrue();
    }

    private LocalDate today() {
        return LocalDate.now(clock);
    }

    private void supply(String number, LocalDate supplyDate, SupplyItemRequest... items) {
        supplyService.create(new SupplyRequest(number, supplyDate, List.of(items)));
    }

    private boolean isOnStopList(long dishId) {
        return dishService.getStopList().stream()
                .anyMatch(dish -> dish.dishId().equals(dishId));
    }

    private DishAvailabilityDto dishById(List<DishAvailabilityDto> dishes, long dishId) {
        return dishes.stream()
                .filter(dish -> dish.dishId().equals(dishId))
                .findFirst()
                .orElseThrow(() -> new AssertionError("Блюда " + dishId + " нет в списке"));
    }
}