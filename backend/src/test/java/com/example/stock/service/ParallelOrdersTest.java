package com.example.stock.service;

import com.example.stock.dto.OrderItemRequest;
import com.example.stock.dto.OrderRequest;
import com.example.stock.dto.SupplyItemRequest;
import com.example.stock.dto.SupplyRequest;
import com.example.stock.domain.Batch;
import com.example.stock.domain.BatchRepository;
import com.example.stock.error.ApiException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

// Параллельные заказы. Здесь нет @Transactional: каждый заказ должен выполняться
// в своей транзакции, как на живом сервере. Иначе тест ничего не проверит.
// Поэтому данные после каждого теста удаляем вручную.
@SpringBootTest
class ParallelOrdersTest {

    // Блюдо 1 «Фрикадельки в сливочном соусе с грибами» на одну порцию:
    // Говядина 150 г, Грибы 100 г, Сливки 100 мл, Лук 50 г.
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
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private Clock clock;

    @BeforeEach
    void clearBefore() {
        clearOrdersAndSupplies();
    }

    @AfterEach
    void clearAfter() {
        clearOrdersAndSupplies();
    }

    @Test
    void parallelOrdersDoNotTakeMoreThanAvailable() throws Exception {
        // Ингредиентов ровно на 2 порции. Пять заказов по одной порции одновременно.
        supplyForPortions(2);

        List<String> results = orderInParallel(5);

        assertThat(results.stream().filter("OK"::equals).count()).isEqualTo(2);
        assertThat(results.stream().filter(result -> !"OK".equals(result)).toList())
                .containsOnly("INSUFFICIENT_INGREDIENTS");

        // Остатки не ушли в минус и списаны ровно на 2 порции.
        assertThat(total(BEEF)).isEqualTo(0);
        assertThat(total(MUSHROOMS)).isEqualTo(0);
        assertThat(total(CREAM)).isEqualTo(0);
        assertThat(total(ONION)).isEqualTo(0);
    }

    @Test
    void parallelOrdersAllSucceedWhenStockIsEnough() throws Exception {
        // Ингредиентов ровно на 5 порций. Все пять заказов должны пройти.
        // Если какое-то списание потеряется, в остатке будет больше нуля.
        supplyForPortions(5);

        List<String> results = orderInParallel(5);

        assertThat(results).containsOnly("OK");
        assertThat(total(BEEF)).isEqualTo(0);
        assertThat(total(MUSHROOMS)).isEqualTo(0);
        assertThat(total(CREAM)).isEqualTo(0);
        assertThat(total(ONION)).isEqualTo(0);
    }

    // Запускает count заказов одновременно и возвращает результат каждого:
    // "OK" или код ошибки. Неожиданные исключения приведут к падению теста.
    private List<String> orderInParallel(int count) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(count);
        CountDownLatch startGate = new CountDownLatch(1);
        List<Future<String>> futures = new ArrayList<>();

        try {
            for (int i = 0; i < count; i++) {
                futures.add(pool.submit(() -> {
                    // Все потоки ждут сигнала и стартуют почти одновременно.
                    startGate.await();
                    try {
                        orderService.create(new OrderRequest(List.of(new OrderItemRequest(DISH_ID, 1))));
                        return "OK";
                    } catch (ApiException ex) {
                        return ex.getCode();
                    }
                }));
            }

            startGate.countDown();

            List<String> results = new ArrayList<>();
            for (Future<String> future : futures) {
                results.add(future.get(30, TimeUnit.SECONDS));
            }
            return results;
        } finally {
            pool.shutdownNow();
        }
    }

    // Поставка ингредиентов ровно на нужное число порций блюда 1.
    private void supplyForPortions(int portions) {
        supplyService.create(new SupplyRequest("T-PAR-" + portions, today(), List.of(
                new SupplyItemRequest(BEEF, 150 * portions, 7),
                new SupplyItemRequest(MUSHROOMS, 100 * portions, 7),
                new SupplyItemRequest(CREAM, 100 * portions, 7),
                new SupplyItemRequest(ONION, 50 * portions, 7))));
    }

    // Порядок важен: сначала строки заказов, потом сами заказы, потом партии и поставки.
    private void clearOrdersAndSupplies() {
        jdbcTemplate.update("DELETE FROM order_item");
        jdbcTemplate.update("DELETE FROM customer_order");
        jdbcTemplate.update("DELETE FROM batch");
        jdbcTemplate.update("DELETE FROM supply");
    }

    private LocalDate today() {
        return LocalDate.now(clock);
    }

    // Сумма остатков продукта по всем партиям.
    private int total(long productId) {
        return batchRepository.findAll().stream()
                .filter(batch -> batch.getProduct().getId() == productId)
                .mapToInt(Batch::getRemainingQuantity)
                .sum();
    }
}