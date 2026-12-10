package com.example.stock.service;

import com.example.stock.domain.Batch;
import com.example.stock.domain.BatchRepository;
import com.example.stock.domain.CustomerOrder;
import com.example.stock.domain.CustomerOrderRepository;
import com.example.stock.domain.OrderItem;
import com.example.stock.domain.OrderItemRepository;
import com.example.stock.domain.Supply;
import com.example.stock.domain.SupplyRepository;
import com.example.stock.dto.HistoryDto;
import com.example.stock.dto.OrderItemDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

// История поставок и заказов. Только чтение, данные здесь не меняются.
// Списки отдаём целиком, новые записи идут первыми.
@Service
public class HistoryService {

    private final SupplyRepository supplyRepository;
    private final BatchRepository batchRepository;
    private final CustomerOrderRepository customerOrderRepository;
    private final OrderItemRepository orderItemRepository;

    public HistoryService(SupplyRepository supplyRepository,
                          BatchRepository batchRepository,
                          CustomerOrderRepository customerOrderRepository,
                          OrderItemRepository orderItemRepository) {
        this.supplyRepository = supplyRepository;
        this.batchRepository = batchRepository;
        this.customerOrderRepository = customerOrderRepository;
        this.orderItemRepository = orderItemRepository;
    }

    // Поставки: сначала по дате поставки (новые), при равной дате по id.
    @Transactional(readOnly = true)
    public List<HistoryDto.SupplyHistory> getSupplies() {
        Map<Long, List<Batch>> batchesBySupply = batchRepository.findAll().stream()
                .collect(Collectors.groupingBy(batch -> batch.getSupply().getId()));

        return supplyRepository.findAll().stream()
                .sorted(Comparator.comparing(Supply::getSupplyDate).reversed()
                        .thenComparing(Supply::getId, Comparator.reverseOrder()))
                .map(supply -> toSupplyHistory(supply, batchesBySupply.getOrDefault(supply.getId(), List.of())))
                .toList();
    }

    // Заказы: сначала по времени создания (новые), при равном времени по id.
    @Transactional(readOnly = true)
    public List<HistoryDto.OrderHistory> getOrders() {
        Map<Long, List<OrderItem>> itemsByOrder = orderItemRepository.findAll().stream()
                .collect(Collectors.groupingBy(item -> item.getOrder().getId()));

        return customerOrderRepository.findAll().stream()
                .sorted(Comparator.comparing(CustomerOrder::getCreatedAt).reversed()
                        .thenComparing(CustomerOrder::getId, Comparator.reverseOrder()))
                .map(order -> toOrderHistory(order, itemsByOrder.getOrDefault(order.getId(), List.of())))
                .toList();
    }

    private HistoryDto.SupplyHistory toSupplyHistory(Supply supply, List<Batch> batches) {
        List<HistoryDto.SupplyItemHistory> items = batches.stream()
                .sorted(Comparator.comparing(Batch::getId))
                .map(batch -> new HistoryDto.SupplyItemHistory(
                        batch.getProduct().getId(),
                        batch.getProduct().getName(),
                        batch.getInitialQuantity(),
                        batch.getShelfLifeDays(),
                        batch.getExpiresAt()))
                .toList();

        return new HistoryDto.SupplyHistory(supply.getId(), supply.getNumber(), supply.getSupplyDate(), items);
    }

    private HistoryDto.OrderHistory toOrderHistory(CustomerOrder order, List<OrderItem> orderItems) {
        List<OrderItemDto> items = orderItems.stream()
                .sorted(Comparator.comparing(OrderItem::getId))
                .map(item -> new OrderItemDto(
                        item.getDish().getId(),
                        item.getDish().getName(),
                        item.getQuantity()))
                .toList();

        return new HistoryDto.OrderHistory(order.getId(), order.getCreatedAt(), items);
    }
}