package com.example.stock.service;

import com.example.stock.dto.BatchDto;
import com.example.stock.dto.BatchStockDto;
import com.example.stock.dto.OrderItemRequest;
import com.example.stock.dto.OrderRequest;
import com.example.stock.dto.SupplyItemRequest;
import com.example.stock.dto.SupplyRequest;
import com.example.stock.dto.SupplyResponse;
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

// Остатки по партиям, оставшиеся дни, просроченные партии и фильтр expiringWithinDays.
// @Transactional откатывает данные после каждого теста.
@SpringBootTest
@Transactional
class StockTest {

    private static final long BEEF = 1L;
    private static final long PORK = 2L;
    private static final long MUSHROOMS = 5L;
    private static final long CREAM = 9L;
    private static final long ONION = 6L;

    @Autowired
    private StockService stockService;

    @Autowired
    private SupplyService supplyService;

    @Autowired
    private OrderService orderService;

    @Autowired
    private Clock clock;

    @Test
    void freshBatchShowsDaysLeftAndIsNotExpired() {
        BatchDto created = supplyOne("T-STK-FRESH", today(), BEEF, 500, 7);

        BatchStockDto batch = findBatch(created.batchId());

        assertThat(batch.expiresAt()).isEqualTo(today().plusDays(7));
        assertThat(batch.daysLeft()).isEqualTo(7);
        assertThat(batch.expired()).isFalse();
    }

    @Test
    void expiredBatchIsMarkedAsExpiredWithNegativeDays() {
        // Поставка неделю назад, срок 3 дня: истёк четыре дня назад.
        BatchDto created = supplyOne("T-STK-OLD", today().minusDays(7), BEEF, 500, 3);

        BatchStockDto batch = findBatch(created.batchId());

        assertThat(batch.expiresAt()).isEqualTo(today().minusDays(4));
        assertThat(batch.daysLeft()).isEqualTo(-4);
        assertThat(batch.expired()).isTrue();
    }

    @Test
    void batchExpiringTodayIsNotExpiredYet() {
        // Срок заканчивается сегодня: это ещё не просрочка.
        BatchDto created = supplyOne("T-STK-TODAY", today().minusDays(2), BEEF, 500, 2);

        BatchStockDto batch = findBatch(created.batchId());

        assertThat(batch.daysLeft()).isEqualTo(0);
        assertThat(batch.expired()).isFalse();
    }

    @Test
    void expiringFilterKeepsBatchesWithinDaysAndExpiredOnes() {
        BatchDto soon = supplyOne("T-STK-SOON", today(), BEEF, 100, 2);
        BatchDto later = supplyOne("T-STK-LATER", today(), PORK, 100, 10);
        BatchDto old = supplyOne("T-STK-FILTER-OLD", today().minusDays(10), BEEF, 100, 3);

        List<Long> result = ids(stockService.getBatches(3));

        assertThat(result).contains(soon.batchId(), old.batchId());
        assertThat(result).doesNotContain(later.batchId());
    }

    @Test
    void batchesAreSortedByExpiryDate() {
        BatchDto late = supplyOne("T-STK-SORT-1", today(), BEEF, 100, 10);
        BatchDto early = supplyOne("T-STK-SORT-2", today(), PORK, 100, 2);

        List<Long> result = ids(stockService.getBatches(null));

        assertThat(result.indexOf(early.batchId())).isLessThan(result.indexOf(late.batchId()));
    }

    @Test
    void negativeDaysParameterIsRejected() {
        ApiException ex = catchThrowableOfType(
                () -> stockService.getBatches(-1), ApiException.class);

        assertThat(ex).isNotNull();
        assertThat(ex.getCode()).isEqualTo("INVALID_PARAMETER");
    }

    @Test
    void batchUsedUpByOrderDisappearsFromBatchList() {
        // Ингредиентов ровно на одну порцию блюда 1.
        SupplyResponse response = supplyService.create(new SupplyRequest("T-STK-ORDER", today(), List.of(
                new SupplyItemRequest(BEEF, 150, 7),
                new SupplyItemRequest(MUSHROOMS, 100, 7),
                new SupplyItemRequest(CREAM, 100, 7),
                new SupplyItemRequest(ONION, 50, 7))));
        Long beefBatchId = response.batches().get(0).batchId();

        orderService.create(new OrderRequest(List.of(new OrderItemRequest(1L, 1))));

        // Партия говядины опустела, в списке партий её быть не должно.
        assertThat(ids(stockService.getBatches(null))).doesNotContain(beefBatchId);
    }

    private LocalDate today() {
        return LocalDate.now(clock);
    }

    private BatchDto supplyOne(String number, LocalDate supplyDate, long productId,
                               int quantity, int shelfLifeDays) {
        return supplyService.create(new SupplyRequest(number, supplyDate, List.of(
                        new SupplyItemRequest(productId, quantity, shelfLifeDays))))
                .batches().get(0);
    }

    private BatchStockDto findBatch(Long batchId) {
        return stockService.getBatches(null).stream()
                .filter(batch -> batch.batchId().equals(batchId))
                .findFirst()
                .orElseThrow(() -> new AssertionError("Партии " + batchId + " нет в списке"));
    }

    private List<Long> ids(List<BatchStockDto> batches) {
        return batches.stream()
                .map(BatchStockDto::batchId)
                .toList();
    }
}