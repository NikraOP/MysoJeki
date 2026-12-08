package com.example.stock.controller;

import com.example.stock.dto.BatchStockDto;
import com.example.stock.dto.StockDto;
import com.example.stock.service.StockService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Два эндпоинта из одного контроллера: /api/stock и /api/batches.
// Пути указаны полностью, потому что базовые пути у них разные.
@RestController
public class StockController {

    private final StockService stockService;

    public StockController(StockService stockService) {
        this.stockService = stockService;
    }

    @GetMapping("/api/stock")
    public List<StockDto> getStock() {
        return stockService.getStock();
    }

    @GetMapping("/api/batches")
    public List<BatchStockDto> getBatches(
            @RequestParam(required = false) Integer expiringWithinDays
    ) {
        return stockService.getBatches(expiringWithinDays);
    }
}