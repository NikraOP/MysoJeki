package com.example.stock.dto;

// Строка в ответе: что заказано.
public record OrderItemDto(
        Long dishId,
        String name,
        int quantity
) {
}