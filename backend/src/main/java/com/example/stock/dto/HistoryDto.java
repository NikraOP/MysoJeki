package com.example.stock.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

// Ответы для истории поставок и заказов.
public final class HistoryDto {

    private HistoryDto() {
    }

    // Поставка с партиями. quantity в партии — исходное количество, а не текущий остаток.
    public record SupplyHistory(
            Long supplyId,
            String number,
            LocalDate supplyDate,
            List<SupplyItemHistory> items
    ) {
    }

    // Одна партия поставки.
    public record SupplyItemHistory(
            Long productId,
            String productName,
            int quantity,
            int shelfLifeDays,
            LocalDate expiresAt
    ) {
    }

    // Заказ с блюдами.
    public record OrderHistory(
            Long orderId,
            LocalDateTime createdAt,
            List<OrderItemDto> items
    ) {
    }
}