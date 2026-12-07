package com.example.stock.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

// Одна позиция поставки: какой продукт, сколько пришло и на сколько дней хватит.
public record SupplyItemRequest(
        @NotNull Long productId,
        @Positive int quantity,
        @Positive int shelfLifeDays
) {
}