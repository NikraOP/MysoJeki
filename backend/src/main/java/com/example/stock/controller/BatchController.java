package com.example.stock.controller;

import com.example.stock.dto.WriteOffResponse;
import com.example.stock.service.BatchService;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/batches")
public class BatchController {

    private final BatchService batchService;

    public BatchController(BatchService batchService) {
        this.batchService = batchService;
    }

    // GET /api/batches лежит в StockController, здесь только списание.
    @PostMapping("/{id}/write-off")
    public WriteOffResponse writeOff(@PathVariable("id") Long id) {
        return batchService.writeOff(id);
    }
}