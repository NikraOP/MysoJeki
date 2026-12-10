package com.example.stock.service;

import com.example.stock.domain.Batch;
import com.example.stock.domain.BatchRepository;
import com.example.stock.dto.SupplyItemRequest;
import com.example.stock.dto.SupplyRequest;
import com.example.stock.dto.WriteOffResponse;
import com.example.stock.error.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Transactional
class BatchWriteOffTest {

    // Говядина, id 1 из миграции V2.
    private static final Long BEEF = 1L;

    @Autowired
    private BatchService batchService;

    @Autowired
    private SupplyService supplyService;

    @Autowired
    private BatchRepository batchRepository;

    @Test
    void expiredBatchIsWrittenOffCompletely() {
        Batch batch = createBatch("TEST-WO-1", LocalDate.now().minusDays(10), 1000, 3);

        WriteOffResponse response = batchService.writeOff(batch.getId());

        assertThat(response.batchId()).isEqualTo(batch.getId());
        assertThat(response.productId()).isEqualTo(BEEF);
        assertThat(response.writtenOffQuantity()).isEqualTo(1000);
        assertThat(batchRepository.findById(batch.getId()).orElseThrow().getRemainingQuantity()).isZero();
    }

    @Test
    void freshBatchCannotBeWrittenOff() {
        Batch batch = createBatch("TEST-WO-2", LocalDate.now(), 500, 10);

        assertErrorCode(batch.getId(), "BATCH_NOT_EXPIRED");
        assertThat(batchRepository.findById(batch.getId()).orElseThrow().getRemainingQuantity()).isEqualTo(500);
    }

    @Test
    void unknownBatchReturnsNotFound() {
        assertErrorCode(999_999L, "BATCH_NOT_FOUND");
    }

    @Test
    void secondWriteOffOfSameBatchIsRejected() {
        Batch batch = createBatch("TEST-WO-3", LocalDate.now().minusDays(10), 300, 3);
        batchService.writeOff(batch.getId());

        assertErrorCode(batch.getId(), "BATCH_ALREADY_EMPTY");
    }

    // Создаёт поставку через сервис и находит её партию по номеру накладной.
    private Batch createBatch(String number, LocalDate supplyDate, int quantity, int shelfLifeDays) {
        supplyService.create(new SupplyRequest(
                number,
                supplyDate,
                List.of(new SupplyItemRequest(BEEF, quantity, shelfLifeDays))
        ));
        return batchRepository.findAll().stream()
                .filter(batch -> batch.getSupply().getNumber().equals(number))
                .findFirst()
                .orElseThrow();
    }

    private void assertErrorCode(Long batchId, String expectedCode) {
        ApiException error = null;
        try {
            batchService.writeOff(batchId);
        } catch (ApiException e) {
            error = e;
        }
        assertThat(error).isNotNull();
        assertThat(error.getCode()).isEqualTo(expectedCode);
    }
}