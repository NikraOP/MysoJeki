package com.example.stock.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.List;

// Тело запроса POST /api/supplies.
// Аннотации проверяются автоматически, если в контроллере стоит @Valid.
public record SupplyRequest(
        @NotBlank String number,
        @NotNull LocalDate supplyDate,
        @NotEmpty List<@Valid SupplyItemRequest> items
) {
}