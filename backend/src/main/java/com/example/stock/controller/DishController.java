package com.example.stock.controller;

import com.example.stock.dto.DishAvailabilityDto;
import com.example.stock.service.DishService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Блюда и стоп-лист. Пути указаны полностью, как в StockController.
@RestController
public class DishController {

    private final DishService dishService;

    public DishController(DishService dishService) {
        this.dishService = dishService;
    }

    @GetMapping("/api/dishes")
    public List<DishAvailabilityDto> getDishes() {
        return dishService.getDishes();
    }

    @GetMapping("/api/stop-list")
    public List<DishAvailabilityDto> getStopList() {
        return dishService.getStopList();
    }
}