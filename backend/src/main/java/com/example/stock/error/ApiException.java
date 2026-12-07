package com.example.stock.error;

import org.springframework.http.HttpStatus;

// Наша ошибка с понятным кодом.
// В сервисе кидаем её, а GlobalExceptionHandler превращает в JSON с нужным статусом.
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String code;
    private final Object details;

    public ApiException(HttpStatus status, String code, String message, Object details) {
        super(message);
        this.status = status;
        this.code = code;
        this.details = details;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }

    public Object getDetails() {
        return details;
    }
}