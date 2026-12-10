package com.example.stock.service;

import com.example.stock.dto.OrderItemRequest;
import com.example.stock.dto.OrderRequest;
import com.example.stock.dto.StockDto;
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

// Остатки продукта: всего, годные и просроченные. Это то, что отдаёт GET /api/stock.
// @Transactional откатывает данные после каждого теста.
@SpringBootTest
@Transactional
class StockTotalsTest {

    private static final long BEEF = 1L;
    private static final long MUSHROOMS = 5L;
    private static final long CREAM = 9L;
    private static final long ONION = 6L;
    // Петрушка (продукт 11) в тестах не поставляется, поэтому остаток всегда 0.
    private static final long PARSLEY = 11L;

    @Autowired
    private StockService stockService;

    @Autowired
    private SupplyService supplyService;

    @Autowired
    private OrderService orderService;

    @Autowired
    private Clock clock;

    @Test
    void totalIsSumOfFreshAndExpired() {
        supply("T-TOT-1", today(), new SupplyItemRequest(BEEF, 1000, 7));
        supply("T-TOT-2", today(), new SupplyItemRequest(BEEF, 500, 3));

        StockDto beef = stock(BEEF);
        assertThat(beef.totalQuantity()).isEqualTo(1500);
        assertThat(beef.freshQuantity()).isEqualTo(1500);
        assertThat(beef.expiredQuantity()).isEqualTo(0);
    }

    @Test
    void productWithoutBatchesHasZeroEverywhere() {
        StockDto parsley = stock(PARSLEY);

        assertThat(parsley.totalQuantity()).isEqualTo(0);
        assertThat(parsley.freshQuantity()).isEqualTo(0);
        assertThat(parsley.expiredQuantity()).isEqualTo(0);
    }

    @Test
    void expiredStockIsSeparatedFromFresh() {
        // Просроченная партия: поставка 10 дней назад, срок 3 дня.
        supply("T-TOT-OLD", today().minusDays(10), new SupplyItemRequest(BEEF, 300, 3));
        supply("T-TOT-FRESH", today(), new SupplyItemRequest(BEEF, 200, 7));

        StockDto beef = stock(BEEF);
        assertThat(beef.freshQuantity()).isEqualTo(200);
        assertThat(beef.expiredQuantity()).isEqualTo(300);
        assertThat(beef.totalQuantity()).isEqualTo(500);
    }

    @Test
    void productWithOnlyExpiredStockHasNoFresh() {
        supply("T-TOT-ONLY-OLD", today().minusDays(10), new SupplyItemRequest(BEEF, 100, 3));

        StockDto beef = stock(BEEF);
        assertThat(beef.freshQuantity()).isEqualTo(0);
        assertThat(beef.expiredQuantity()).isEqualTo(100);
        assertThat(beef.totalQuantity()).isEqualTo(100);
    }

    @Test
    void batchExpiringTodayIsStillFresh() {
        // Срок заканчивается сегодня: это ещё не просрочка, как и в /api/batches и при заказе.
        supply("T-TOT-TODAY", today().minusDays(2), new SupplyItemRequest(BEEF, 100, 2));

        StockDto beef = stock(BEEF);
        assertThat(beef.freshQuantity()).isEqualTo(100);
        assertThat(beef.expiredQuantity()).isEqualTo(0);
    }

    @Test
    void totalDropsAfterOrderAndOnlyFreshIsUsed() {
        // Говядины 1150 г, на одну порцию блюда 1 нужно 150 г.
        supply("T-TOT-ORDER", today(),
                new SupplyItemRequest(BEEF, 1150, 7),
                new SupplyItemRequest(MUSHROOMS, 100, 7),
                new SupplyItemRequest(CREAM, 100, 7),
                new SupplyItemRequest(ONION, 50, 7));

        orderService.create(new OrderRequest(List.of(new OrderItemRequest(1L, 1))));

        StockDto beef = stock(BEEF);
        assertThat(beef.totalQuantity()).isEqualTo(1000);
        assertThat(beef.freshQuantity()).isEqualTo(1000);
        assertThat(beef.expiredQuantity()).isEqualTo(0);

        assertThat(stock(MUSHROOMS).totalQuantity()).isEqualTo(0);
        assertThat(stock(CREAM).totalQuantity()).isEqualTo(0);
        assertThat(stock(ONION).totalQuantity()).isEqualTo(0);
    }

    @Test
    void eachProductAppearsOnceInStockList() {
        List<StockDto> stock = stockService.getStock();

        long distinctIds = stock.stream()
                .map(StockDto::productId)
                .distinct()
                .count();

        assertThat(distinctIds).isEqualTo(stock.size());
        assertThat(stock.stream().map(StockDto::productId)).contains(BEEF, PARSLEY);
    }

    private LocalDate today() {
        return LocalDate.now(clock);
    }

    private void supply(String number, LocalDate supplyDate, SupplyItemRequest... items) {
        supplyService.create(new SupplyRequest(number, supplyDate, List.of(items)));
    }

    private StockDto stock(long productId) {
        return stockService.getStock().stream()
                .filter(stock -> stock.productId().equals(productId))
                .findFirst()
                .orElseThrow(() -> new AssertionError("Продукта " + productId + " нет в остатках"));
    }
}