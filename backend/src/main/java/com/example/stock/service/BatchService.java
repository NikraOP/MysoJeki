package com.example.stock.service;

import com.example.stock.domain.Batch;
import com.example.stock.domain.BatchRepository;
import com.example.stock.dto.WriteOffResponse;
import com.example.stock.error.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.Map;

// Списание просроченных партий. Остаток партии обнуляется целиком.
// Заказы просроченные партии не используют, поэтому отдельная блокировка не нужна.
@Service
public class BatchService {

    private final BatchRepository batchRepository;
    private final Clock clock;

    public BatchService(BatchRepository batchRepository, Clock clock) {
        this.batchRepository = batchRepository;
        this.clock = clock;
    }

    @Transactional
    public WriteOffResponse writeOff(Long batchId) {
        Batch batch = batchRepository.findById(batchId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "BATCH_NOT_FOUND",
                        "Партия не найдена",
                        Map.of("batchId", batchId)
                ));

        // День окончания срока ещё годный, поэтому списывать можно только строго позже.
        LocalDate today = LocalDate.now(clock);
        if (!batch.getExpiresAt().isBefore(today)) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "BATCH_NOT_EXPIRED",
                    "Партия ещё не просрочена, списать можно только просроченную",
                    Map.of("batchId", batchId, "expiresAt", batch.getExpiresAt())
            );
        }

        if (batch.getRemainingQuantity() == 0) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "BATCH_ALREADY_EMPTY",
                    "В партии уже нет остатка для списания",
                    Map.of("batchId", batchId)
            );
        }

        int writtenOff = batch.getRemainingQuantity();
        batch.takeQuantity(writtenOff);

        return new WriteOffResponse(batch.getId(), batch.getProduct().getId(), writtenOff);
    }
}