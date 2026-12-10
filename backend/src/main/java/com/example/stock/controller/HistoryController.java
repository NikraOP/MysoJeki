package com.example.stock.controller;

import com.example.stock.dto.HistoryDto;
import com.example.stock.service.HistoryService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// История поставок и заказов. Только GET.
// POST для поставок и заказов остаётся в SupplyController и OrderController.
@RestController
public class HistoryController {

    private final HistoryService historyService;

    public HistoryController(HistoryService historyService) {
        this.historyService = historyService;
    }

    @GetMapping("/api/supplies")
    public List<HistoryDto.SupplyHistory> supplies() {
        return historyService.getSupplies();
    }

    @GetMapping("/api/orders")
    public List<HistoryDto.OrderHistory> orders() {
        return historyService.getOrders();
    }
}