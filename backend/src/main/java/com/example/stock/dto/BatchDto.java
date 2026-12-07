package com.example.stock.dto;

import java.time.LocalDate;

// Партия, которую сервер создал из поставки.
public record BatchDto(
        Long batchId,
        Long productId,
        int quantity,
        LocalDate expiresAt
) {
}