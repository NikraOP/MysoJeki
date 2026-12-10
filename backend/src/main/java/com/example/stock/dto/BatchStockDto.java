package com.example.stock.dto;

import java.time.LocalDate;

// Партия с остатком для склада и для списка «скоро испортится».
// daysLeft < 0 значит срок уже прошёл, тогда expired = true.
// supplyNumber и supplyDate показывают, из какой накладной пришла партия.
public record BatchStockDto(
        Long batchId,
        Long productId,
        String productName,
        String supplyNumber,
        LocalDate supplyDate,
        int quantity,
        LocalDate expiresAt,
        long daysLeft,
        boolean expired
) {
}