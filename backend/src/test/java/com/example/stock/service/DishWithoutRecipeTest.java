package com.example.stock.service;

import com.example.stock.dto.DishAvailabilityDto;
import com.example.stock.dto.OrderItemRequest;
import com.example.stock.dto.OrderRequest;
import com.example.stock.error.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;

// Блюдо без состава: в меню оно есть, но готовить его нечем.
// Оно должно быть недоступным, попадать в стоп-лист и не проходить в заказ.
// @Transactional откатывает созданное блюдо после каждого теста.
@SpringBootTest
@Transactional
class DishWithoutRecipeTest {

    // Id 100 выбран специально. Блюда 1–7 из миграции V7 вставлены с явными id,
    // и счётчик автоинкремента H2 их не учитывает. Поэтому блюдо для теста
    // вставляем через JdbcTemplate с явным id, без состава.
    private static final long DISH_ID = 100L;

    @Autowired
    private DishService dishService;

    @Autowired
    private OrderService orderService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void dishWithoutRecipeIsNotAvailable() {
        insertDishWithoutRecipe("Блюдо без состава (тест)");

        DishAvailabilityDto result = findDish(dishService.getDishes(), DISH_ID);

        assertThat(result.available()).isFalse();
        assertThat(result.missingIngredients()).isEmpty();
    }

    @Test
    void dishWithoutRecipeIsOnStopList() {
        insertDishWithoutRecipe("Блюдо без состава 2 (тест)");

        DishAvailabilityDto result = findDish(dishService.getStopList(), DISH_ID);

        assertThat(result.available()).isFalse();
    }

    @Test
    void orderOfDishWithoutRecipeIsRejected() {
        insertDishWithoutRecipe("Блюдо без состава 3 (тест)");

        ApiException ex = catchThrowableOfType(
                () -> orderService.create(new OrderRequest(List.of(new OrderItemRequest(DISH_ID, 1)))),
                ApiException.class);

        assertThat(ex).isNotNull();
        assertThat(ex.getCode()).isEqualTo("DISH_WITHOUT_RECIPE");
    }

    private void insertDishWithoutRecipe(String name) {
        jdbcTemplate.update("INSERT INTO dish (id, name) VALUES (?, ?)", DISH_ID, name);
    }

    private DishAvailabilityDto findDish(List<DishAvailabilityDto> dishes, long dishId) {
        return dishes.stream()
                .filter(dish -> dish.dishId() == dishId)
                .findFirst()
                .orElseThrow(() -> new AssertionError("Блюда " + dishId + " нет в списке"));
    }
}