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

    // Остаток каждого продукта: всего, годный и просроченный.
    // Продукты без партий тоже возвращаем, с нулями.
    // Партия считается просроченной, только если срок прошёл вчера или раньше.
    // В день окончания срока товар ещё годный, как и при заказе.
    @Transactional(readOnly = true)
    public List<StockDto> getStock() {
        LocalDate today = LocalDate.now(clock);

        Map<Long, List<Batch>> batchesByProduct = batchRepository.findAll().stream()
                .collect(Collectors.groupingBy(batch -> batch.getProduct().getId()));

        return productRepository.findAll().stream()
                .sorted(Comparator.comparing(Product::getId))
                .map(product -> toStockDto(product, batchesByProduct.getOrDefault(product.getId(), List.of()), today))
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

    private StockDto toStockDto(Product product, List<Batch> batches, LocalDate today) {
        int fresh = 0;
        int expired = 0;

        for (Batch batch : batches) {
            if (batch.getExpiresAt().isBefore(today)) {
                expired += batch.getRemainingQuantity();
            } else {
                fresh += batch.getRemainingQuantity();
            }
        }

        return new StockDto(
                product.getId(),
                product.getName(),
                fresh + expired,
                fresh,
                expired,
                product.getUnit()
        );
    }

    private BatchStockDto toBatchStockDto(Batch batch, LocalDate today) {
        long daysLeft = ChronoUnit.DAYS.between(today, batch.getExpiresAt());
        return new BatchStockDto(
                batch.getId(),
                batch.getProduct().getId(),
                batch.getProduct().getName(),
                batch.getSupply().getNumber(),
                batch.getSupply().getSupplyDate(),
                batch.getRemainingQuantity(),
                batch.getExpiresAt(),
                daysLeft,
                daysLeft < 0
        );
    }
}