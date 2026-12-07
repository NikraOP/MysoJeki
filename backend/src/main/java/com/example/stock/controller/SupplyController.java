package com.example.stock.controller;

import com.example.stock.dto.SupplyRequest;
import com.example.stock.dto.SupplyResponse;
import com.example.stock.service.SupplyService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Принимает поставку по HTTP. Сама логика живёт в SupplyService.
@RestController
@RequestMapping("/api/supplies")
public class SupplyController {

    private final SupplyService supplyService;

    public SupplyController(SupplyService supplyService) {
        this.supplyService = supplyService;
    }

    // @Valid проверяет поля запроса, если что-то не так, сразу вернётся 400.
    // Успешное создание возвращает 201, как мы договорились с фронтом.
    @PostMapping
    public ResponseEntity<SupplyResponse> create(@Valid @RequestBody SupplyRequest request) {
        SupplyResponse response = supplyService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}