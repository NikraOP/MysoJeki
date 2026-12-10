package com.example.stock.service;

import com.example.stock.dto.HistoryDto;
import com.example.stock.dto.OrderItemRequest;
import com.example.stock.dto.OrderRequest;
import com.example.stock.dto.OrderResponse;
import com.example.stock.dto.SupplyItemRequest;
import com.example.stock.dto.SupplyRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

// Проверяем историю поставок и заказов.
// @Transactional откатывает все изменения после каждого теста.
@SpringBootTest
@Transactional
class HistoryTest {

    private static final long DISH_ID = 1L;
    private static final long BEEF = 1L;
    private static final long MUSHROOMS = 5L;
    private static final long CREAM = 9L;
    private static final long ONION = 6L;

    @Autowired
    private SupplyService supplyService;

    @Autowired
    private OrderService orderService;

    @Autowired
    private HistoryService historyService;

    @Test
    void suppliesAreListedNewestFirst() {
        supplyService.create(new SupplyRequest("TEST-HIST-1", LocalDate.now().minusDays(3), List.of(
                new SupplyItemRequest(BEEF, 1000, 10))));
        supplyService.create(new SupplyRequest("TEST-HIST-2", LocalDate.now(), List.of(
                new SupplyItemRequest(MUSHROOMS, 300, 5))));

        List<String> numbers = ourSupplies().stream()
                .map(HistoryDto.SupplyHistory::number)
                .toList();

        assertThat(numbers).containsExactly("TEST-HIST-2", "TEST-HIST-1");
    }

    @Test
    void supplyItemShowsInitialQuantityEvenAfterOrder() {
        supplyFreshEnough("TEST-HIST-3");
        orderService.create(new OrderRequest(List.of(new OrderItemRequest(DISH_ID, 1))));

        HistoryDto.SupplyItemHistory beef = ourSupplies().get(0).items().stream()
                .filter(item -> item.productId().equals(BEEF))
                .findFirst()
                .orElseThrow();

        // На складе после заказа осталось 850 г, но в истории поставки остаётся исходное количество.
        assertThat(beef.quantity()).isEqualTo(1000);
    }

    @Test
    void ordersAreListedNewestFirstWithItems() {
        supplyFreshEnough("TEST-HIST-4");
        OrderResponse first = orderService.create(new OrderRequest(List.of(new OrderItemRequest(DISH_ID, 1))));
        OrderResponse second = orderService.create(new OrderRequest(List.of(new OrderItemRequest(DISH_ID, 1))));

        List<HistoryDto.OrderHistory> ours = historyService.getOrders().stream()
                .filter(order -> order.orderId().equals(first.orderId()) || order.orderId().equals(second.orderId()))
                .toList();

        assertThat(ours).hasSize(2);
        assertThat(ours.get(0).orderId()).isEqualTo(second.orderId());
        assertThat(ours.get(1).orderId()).isEqualTo(first.orderId());
        assertThat(ours.get(0).items()).hasSize(1);
        assertThat(ours.get(0).items().get(0).dishId()).isEqualTo(DISH_ID);
        assertThat(ours.get(0).items().get(0).quantity()).isEqualTo(1);
    }

    // Берём только поставки из тестов, чтобы чужие данные не мешали проверке.
    private List<HistoryDto.SupplyHistory> ourSupplies() {
        return historyService.getSupplies().stream()
                .filter(supply -> supply.number().startsWith("TEST-HIST"))
                .toList();
    }

    private void supplyFreshEnough(String number) {
        supplyService.create(new SupplyRequest(number, LocalDate.now(), List.of(
                new SupplyItemRequest(BEEF, 1000, 10),
                new SupplyItemRequest(MUSHROOMS, 500, 10),
                new SupplyItemRequest(CREAM, 350, 10),
                new SupplyItemRequest(ONION, 200, 10)
        )));
    }
}