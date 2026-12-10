package com.example.stock.dto;

// Ответ на списание просроченной партии.
public record WriteOffResponse(Long batchId, Long productId, int writtenOffQuantity) {
}