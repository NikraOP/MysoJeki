package com.example.stock.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

// Одна строка заказа: блюдо и количество порций.
// Больше 100 порций одного блюда за раз не принимаем, чтобы не считать огромные числа.
public record OrderItemRequest(
        @NotNull Long dishId,
        @Positive @Max(100) int quantity
) {
}