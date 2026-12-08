package com.example.stock.dto;

// Остаток одного продукта по всем его партиям.
public record StockDto(
        Long productId,
        String name,
        int totalQuantity,
        String unit
) {
}