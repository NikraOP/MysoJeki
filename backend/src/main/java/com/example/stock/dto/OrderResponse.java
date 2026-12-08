package com.example.stock.dto;

import java.util.List;

// Ответ после успешного заказа.
public record OrderResponse(
        Long orderId,
        List<OrderItemDto> items
) {
}