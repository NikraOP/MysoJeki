package com.example.stock.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

// Заказ из одного или нескольких блюд.
// @NotEmpty: список не пустой.
// @NotNull внутри списка: в нём не должно быть null-элементов.
// @Valid: проверяет поля самих элементов (dishId и quantity).
public record OrderRequest(
        @NotEmpty List<@NotNull @Valid OrderItemRequest> items
) {
}