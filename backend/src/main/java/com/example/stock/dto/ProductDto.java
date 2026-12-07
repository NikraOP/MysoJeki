package com.example.stock.dto;

// Один продукт в ответе API.
// Поля совпадают с тем, что мы договорились показывать фронту.
public record ProductDto(Long id, String name, String unit) {
}