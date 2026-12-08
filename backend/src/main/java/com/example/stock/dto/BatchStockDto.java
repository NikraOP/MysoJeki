package com.example.stock.dto;

import java.time.LocalDate;

// Партия с остатком. daysLeft отрицательный, если срок уже прошёл.
public record BatchStockDto(
        Long batchId,
        Long productId,
        String productName,
        int quantity,
        LocalDate expiresAt,
        long daysLeft,
        boolean expired
) {
}