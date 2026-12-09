package com.example.stock.service;

import com.example.stock.dto.SupplyItemRequest;
import com.example.stock.dto.SupplyRequest;
import com.example.stock.dto.SupplyResponse;
import com.example.stock.error.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

// Тесты поставок. @Transactional откатывает данные после каждого теста,
// поэтому тесты не мешают друг другу и не зависят от порядка запуска.
@SpringBootTest
@Transactional
class SupplyServiceTest {

    @Autowired
    private SupplyService supplyService;

    @Test
    void batchGetsExpiryDateFromSupplyDatePlusShelfLife() {
        // Поставка 8 декабря, срок 7 дней: партия должна истечь 15 декабря.
        LocalDate supplyDate = LocalDate.of(2026, 12, 8);

        SupplyResponse response = supplyService.create(new SupplyRequest(
                "T-EXPIRY-1",
                supplyDate,
                List.of(new SupplyItemRequest(1L, 5000, 7))
        ));

        assertEquals(1, response.batches().size());
        var batch = response.batches().get(0);
        assertEquals(1L, batch.productId());
        assertEquals(5000, batch.quantity());
        assertEquals(LocalDate.of(2026, 12, 15), batch.expiresAt());
    }

    @Test
    void eachItemOfSupplyGetsItsOwnBatch() {
        SupplyResponse response = supplyService.create(new SupplyRequest(
                "T-MANY-1",
                LocalDate.of(2026, 12, 8),
                List.of(
                        new SupplyItemRequest(1L, 5000, 7),
                        new SupplyItemRequest(2L, 3000, 3)
                )
        ));

        assertEquals(2, response.batches().size());
        assertEquals(LocalDate.of(2026, 12, 11), response.batches().get(1).expiresAt());
    }

    @Test
    void duplicateSupplyNumberIsRejected() {
        supplyService.create(new SupplyRequest(
                "T-DUP-1",
                LocalDate.of(2026, 12, 8),
                List.of(new SupplyItemRequest(1L, 100, 7))
        ));

        ApiException ex = assertThrows(ApiException.class, () ->
                supplyService.create(new SupplyRequest(
                        "T-DUP-1",
                        LocalDate.of(2026, 12, 8),
                        List.of(new SupplyItemRequest(1L, 100, 7))
                ))
        );

        assertEquals("SUPPLY_NUMBER_EXISTS", ex.getCode());
    }
}