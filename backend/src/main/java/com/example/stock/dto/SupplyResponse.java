package com.example.stock.dto;

import java.util.List;

// Ответ после успешного создания поставки.
public record SupplyResponse(
        Long supplyId,
        List<BatchDto> batches
) {
}