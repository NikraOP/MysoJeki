package com.example.stock.dto;

// Остаток одного продукта по всем его партиям.
// totalQuantity = freshQuantity + expiredQuantity.
// freshQuantity - годный (срок не прошёл), expiredQuantity - просрочен и подлежит списанию.
public record StockDto(
        Long productId,
        String name,
        int totalQuantity,
        int freshQuantity,
        int expiredQuantity,
        String unit
) {
}