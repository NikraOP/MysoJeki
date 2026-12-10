package com.example.stock.service;

import com.example.stock.dto.BatchStockDto;
import com.example.stock.dto.SupplyItemRequest;
import com.example.stock.dto.SupplyRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

// Проверяем, что /api/batches показывает номер накладной и дату поставки для каждой партии.
// @Transactional откатывает все изменения после каждого теста, поэтому база остаётся чистой
// для остальных тестов.
@SpringBootTest
@Transactional
class BatchSupplyInfoTest {

    @Autowired
    private SupplyService supplyService;

    @Autowired
    private StockService stockService;

    @Test
    void batchShowsSupplyNumberAndDate() {
        LocalDate supplyDate = LocalDate.of(2026, 12, 8);
        supplyService.create(new SupplyRequest("TEST-BATCH-1", supplyDate, List.of(new SupplyItemRequest(1L, 500, 10))));

        List<BatchStockDto> ours = ourBatches();

        assertThat(ours).hasSize(1);
        assertThat(ours.get(0).supplyNumber()).isEqualTo("TEST-BATCH-1");
        assertThat(ours.get(0).supplyDate()).isEqualTo(supplyDate);
    }

    @Test
    void eachBatchShowsItsOwnSupply() {
        supplyService.create(new SupplyRequest("TEST-BATCH-2", LocalDate.of(2026, 12, 1), List.of(new SupplyItemRequest(1L, 300, 5))));
        supplyService.create(new SupplyRequest("TEST-BATCH-3", LocalDate.of(2026, 12, 8), List.of(new SupplyItemRequest(1L, 300, 20))));

        List<BatchStockDto> ours = ourBatches();

        // Сортировка по сроку: первой идёт партия с более ранним сроком.
        // Срок первой: 2026-12-06, второй: 2026-12-28.
        assertThat(ours).hasSize(2);
        assertThat(ours.get(0).supplyNumber()).isEqualTo("TEST-BATCH-2");
        assertThat(ours.get(0).supplyDate()).isEqualTo(LocalDate.of(2026, 12, 1));
        assertThat(ours.get(1).supplyNumber()).isEqualTo("TEST-BATCH-3");
        assertThat(ours.get(1).supplyDate()).isEqualTo(LocalDate.of(2026, 12, 8));
    }

    // Берём только партии из тестовых поставок, чтобы чужие данные не мешали проверке.
    private List<BatchStockDto> ourBatches() {
        return stockService.getBatches(null).stream()
                .filter(batch -> batch.supplyNumber().startsWith("TEST-BATCH"))
                .toList();
    }
}