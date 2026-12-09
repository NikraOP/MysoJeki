package com.example.stock.config;

import com.example.stock.domain.SupplyRepository;
import com.example.stock.dto.SupplyItemRequest;
import com.example.stock.dto.SupplyRequest;
import com.example.stock.service.SupplyService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

// Демо-данные для показа: при старте создаём три поставки, чтобы остатки и блюда не были пустыми.
// Работает только с профилем demo. Без него класс не создаётся, и тесты его не затрагивают.
// Даты берём от сегодняшнего дня, поэтому ссрок годности всегда актуальный.
@Component
@Profile("demo")
public class DemoDataLoader implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataLoader.class);

    private final SupplyService supplyService;
    private final SupplyRepository supplyRepository;
    private final Clock clock;

    public DemoDataLoader(SupplyService supplyService,
                          SupplyRepository supplyRepository,
                          Clock clock) {
        this.supplyService = supplyService;
        this.supplyRepository = supplyRepository;
        this.clock = clock;
    }

    @Override
    public void run(ApplicationArguments args) {
        // Если поставки уже есть, ничего не добавляем, чтобы не дублировать данные.
        if (supplyRepository.count() > 0) {
            log.info("Демо-данные не добавляю: поставки уже есть");
            return;
        }

        LocalDate today = LocalDate.now(clock);

        try {
            supplyService.create(new SupplyRequest("S-001", today, List.of(
                    new SupplyItemRequest(1L, 5000, 7),   // Говядина
                    new SupplyItemRequest(2L, 3000, 3)    // Свинина
            )));

            supplyService.create(new SupplyRequest("S-005", today, List.of(
                    new SupplyItemRequest(5L, 1000, 5),   // Грибы
                    new SupplyItemRequest(9L, 500, 5),    // Сливки
                    new SupplyItemRequest(6L, 500, 10)    // Лук репчатый
            )));

            supplyService.create(new SupplyRequest("S-007", today, List.of(
                    new SupplyItemRequest(1L, 1000, 3)    // Говядина
            )));

            log.info("Демо-данные добавлены: поставки S-001, S-005, S-007");
        } catch (RuntimeException ex) {
            // Если демо-данные не добавились, сервер всё равно должен запуститься.
            log.warn("Не удалось добавить демо-данные", ex);
        }
    }
}