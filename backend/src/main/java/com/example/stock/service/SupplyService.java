package com.example.stock.service;

import com.example.stock.domain.Batch;
import com.example.stock.domain.BatchRepository;
import com.example.stock.domain.Product;
import com.example.stock.domain.ProductRepository;
import com.example.stock.domain.Supply;
import com.example.stock.domain.SupplyRepository;
import com.example.stock.dto.BatchDto;
import com.example.stock.dto.SupplyItemRequest;
import com.example.stock.dto.SupplyRequest;
import com.example.stock.dto.SupplyResponse;
import com.example.stock.error.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

// Здесь живёт логика создания поставки:
// проверяем номер и продукты, создаём поставку и партии с датами истечения.
@Service
public class SupplyService {

    private final SupplyRepository supplyRepository;
    private final BatchRepository batchRepository;
    private final ProductRepository productRepository;

    public SupplyService(SupplyRepository supplyRepository,
                         BatchRepository batchRepository,
                         ProductRepository productRepository) {
        this.supplyRepository = supplyRepository;
        this.batchRepository = batchRepository;
        this.productRepository = productRepository;
    }

    // @Transactional: если что-то упадёт посередине, всё откатится.
    // Не будет такого, что поставка создалась, а часть партий нет.
    @Transactional
    public SupplyResponse create(SupplyRequest request) {
        // 1. Номер поставки должен быть уникальным.
        if (supplyRepository.existsByNumber(request.number())) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "SUPPLY_NUMBER_EXISTS",
                    "Поставка с номером " + request.number() + " уже есть",
                    null);
        }

        // 2. Все продукты из поставки должны существовать.
        Set<Long> productIds = request.items().stream()
                .map(SupplyItemRequest::productId)
                .collect(Collectors.toSet());

        Map<Long, Product> productsById = productRepository.findAllById(productIds).stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));

        List<Long> missing = productIds.stream()
                .filter(id -> !productsById.containsKey(id))
                .toList();

        if (!missing.isEmpty()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "PRODUCT_NOT_FOUND",
                    "Некоторых продуктов нет в справочнике",
                    Map.of("productIds", missing));
        }

        // 3. Создаём саму поставку.
        Supply supply = supplyRepository.save(new Supply(request.number(), request.supplyDate()));

        // 4. По каждой позиции создаём партию.
        // Срок истечения = дата поставки + срок годности этой позиции.
        List<Batch> batches = request.items().stream()
                .map(item -> new Batch(
                        supply,
                        productsById.get(item.productId()),
                        item.quantity(),
                        item.shelfLifeDays(),
                        request.supplyDate().plusDays(item.shelfLifeDays())))
                .toList();

        List<Batch> savedBatches = batchRepository.saveAll(batches);

        // 5. Собираем ответ.
        List<BatchDto> batchDtos = savedBatches.stream()
                .map(b -> new BatchDto(
                        b.getId(),
                        b.getProduct().getId(),
                        b.getInitialQuantity(),
                        b.getExpiresAt()))
                .toList();

        return new SupplyResponse(supply.getId(), batchDtos);
    }
}