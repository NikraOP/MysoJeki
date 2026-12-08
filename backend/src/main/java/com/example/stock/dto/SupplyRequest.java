package com.example.stock.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.List;

// Запрос на создание поставки. Пустой элемент в списке items запрещён.
public record SupplyRequest(
        @NotBlank String number,
        @NotNull LocalDate supplyDate,
        @NotEmpty List<@NotNull @Valid SupplyItemRequest> items
) {
}