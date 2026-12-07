package com.example.stock.domain;

import org.springframework.data.jpa.repository.JpaRepository;

public interface SupplyRepository extends JpaRepository<Supply, Long> {

    // Spring сам превратит название метода в запрос.
    // Понадобится, чтобы не создать две поставки с одним номером.
    boolean existsByNumber(String number);
}