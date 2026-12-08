package com.example.stock.service;

import com.example.stock.domain.Batch;
import com.example.stock.domain.BatchRepository;
import com.example.stock.domain.Product;
import com.example.stock.domain.ProductRepository;
import com.example.stock.dto.BatchStockDto;
import com.example.stock.dto.StockDto;
import com.example.stock.error.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class StockService {

    private final ProductRepository productRepository;
    private final BatchRepository batchRepository;
    private final Clock clock;

    public StockService(ProductRepository productRepository, BatchRepository batchRepository, Clock clock) {
        this.productRepository = productRepository;
        this.batchRepository = batchRepository;
        this.clock = clock;
    }

    // Общий остаток каждого продукта, включая просроченные партии.
    // Продукты без остатка тоже возвращаем, с количеством 0.
    @Transactional(readOnly = true)
    public List<StockDto> getStock() {
        Map<Long, Integer> totals = batchRepository.findAll().stream()
                .collect(Collectors.groupingBy(
                        batch -> batch.getProduct().getId(),
                        Collectors.summingInt(Batch::getRemainingQuantity)
                ));

        return productRepository.findAll().stream()
                .sorted(Comparator.comparing(Product::getId))
                .map(product -> new StockDto(
                        product.getId(),
                        product.getName(),
                        totals.getOrDefault(product.getId(), 0),
                        product.getUnit()
                ))
                .toList();
    }

    // Партии с остатком, отсортированные по сроку. Если передан expiringWithinDays,
    // оставляем только партии, у которых осталось не больше этого числа дней
    // (просроченные тоже попадают в список).
    @Transactional(readOnly = true)
    public List<BatchStockDto> getBatches(Integer expiringWithinDays) {
        if (expiringWithinDays != null && expiringWithinDays < 0) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "INVALID_PARAMETER",
                    "Количество дней не может быть отрицательным",
                    Map.of("expiringWithinDays", expiringWithinDays)
            );
        }

        LocalDate today = LocalDate.now(clock);

        return batchRepository.findAll().stream()
                .filter(batch -> batch.getRemainingQuantity() > 0)
                .map(batch -> toBatchStockDto(batch, today))
                .filter(dto -> expiringWithinDays == null || dto.daysLeft() <= expiringWithinDays)
                .sorted(Comparator.comparing(BatchStockDto::expiresAt)
                        .thenComparing(BatchStockDto::batchId))
                .toList();
    }

    private BatchStockDto toBatchStockDto(Batch batch, LocalDate today) {
        long daysLeft = ChronoUnit.DAYS.between(today, batch.getExpiresAt());
        return new BatchStockDto(
                batch.getId(),
                batch.getProduct().getId(),
                batch.getProduct().getName(),
                batch.getRemainingQuantity(),
                batch.getExpiresAt(),
                daysLeft,
                daysLeft < 0
        );
    }
}