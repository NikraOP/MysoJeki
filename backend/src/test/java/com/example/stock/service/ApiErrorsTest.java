package com.example.stock.service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

// Проверяем ошибки через настоящие HTTP-запросы: статус и код в ответе.
// Тест поднимает сервер на случайном порту. Здесь нет @Transactional,
// потому что все запросы в этом тесте ничего не записывают в базу:
// они либо отклоняются до списания, либо только читают данные.
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
class ApiErrorsTest {

    @Value("${local.server.port}")
    private int port;

    private final HttpClient client = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    @Test
    void unknownAddressReturnsNotFound() throws Exception {
        HttpResponse<String> response = get("/api/nothing");

        assertThat(response.statusCode()).isEqualTo(404);
        assertThat(response.body()).contains("NOT_FOUND");
    }

    @Test
    void wrongHttpMethodReturnsMethodNotAllowed() throws Exception {
        HttpResponse<String> response = post("/api/stop-list", "{}");

        assertThat(response.statusCode()).isEqualTo(405);
        assertThat(response.body()).contains("METHOD_NOT_ALLOWED");
    }

    @Test
    void wrongQueryParameterReturnsInvalidParameter() throws Exception {
        HttpResponse<String> response = get("/api/batches?expiringWithinDays=abc");

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(response.body()).contains("INVALID_PARAMETER");
    }

    @Test
    void emptyOrderReturnsValidationError() throws Exception {
        HttpResponse<String> response = post("/api/orders", "{}");

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(response.body()).contains("VALIDATION_ERROR");
    }

    @Test
    void nullItemInOrderReturnsValidationError() throws Exception {
        HttpResponse<String> response = post("/api/orders", "{\"items\":[null]}");

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(response.body()).contains("VALIDATION_ERROR");
    }

    @Test
    void tooManyPortionsReturnsValidationError() throws Exception {
        HttpResponse<String> response = post("/api/orders",
                "{\"items\":[{\"dishId\":1,\"quantity\":101}]}");

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(response.body()).contains("VALIDATION_ERROR");
    }

    @Test
    void brokenJsonReturnsBadJson() throws Exception {
        HttpResponse<String> response = post("/api/orders", "{\"items\":");

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(response.body()).contains("BAD_JSON");
    }

    @Test
    void unknownDishReturnsDishNotFound() throws Exception {
        HttpResponse<String> response = post("/api/orders",
                "{\"items\":[{\"dishId\":999,\"quantity\":1}]}");

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(response.body()).contains("DISH_NOT_FOUND");
    }

    private HttpResponse<String> get(String path) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(uri(path))
                .GET()
                .build();
        return send(request);
    }

    private HttpResponse<String> post(String path, String body) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(uri(path))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();
        return send(request);
    }

    private HttpResponse<String> send(HttpRequest request) throws Exception {
        return client.send(request, HttpResponse.BodyHandlers.ofString());
    }

    private URI uri(String path) {
        return URI.create("http://localhost:" + port + path);
    }
}