package com.example.stock.error;

// Тело ошибки, которое уходит фронту.
// Название специально не ErrorResponse, чтобы не путать со стандартным классом Spring.
public record ApiErrorResponse(String code, String message, Object details) {
}