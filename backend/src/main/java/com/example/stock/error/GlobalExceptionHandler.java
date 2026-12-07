package com.example.stock.error;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.LinkedHashMap;
import java.util.Map;

// Ловит ошибки из всех контроллеров и отдаёт их в одном формате.
@RestControllerAdvice
public class GlobalExceptionHandler {

    // Наши ошибки: конфликт, не найден продукт и так далее.
    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ApiErrorResponse> handleApi(ApiException ex) {
        ApiErrorResponse body = new ApiErrorResponse(ex.getCode(), ex.getMessage(), ex.getDetails());
        return ResponseEntity.status(ex.getStatus()).body(body);
    }

    // Не прошли проверки @NotBlank, @Positive и так далее.
    // В details отдаём, какое поле не так, например "items[0].quantity".
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> fields = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
                .forEach(err -> fields.putIfAbsent(err.getField(), err.getDefaultMessage()));

        ApiErrorResponse body = new ApiErrorResponse(
                "VALIDATION_ERROR",
                "Некоторые поля заполнены неправильно",
                fields);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }

    // Пришёл битый JSON, например пропущена запятая.
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiErrorResponse> handleBadJson(HttpMessageNotReadableException ex) {
        ApiErrorResponse body = new ApiErrorResponse(
                "BAD_JSON",
                "Не получилось прочитать тело запроса",
                null);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }
}