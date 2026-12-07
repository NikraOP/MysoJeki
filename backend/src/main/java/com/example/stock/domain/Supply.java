package com.example.stock.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDate;

// Поставка: документ, который привёз продукты.
// Сами продукты лежат в партиях (Batch), у каждой партии свой срок годности.
@Entity
@Table(name = "supply")
public class Supply {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String number;

    @Column(name = "supply_date", nullable = false)
    private LocalDate supplyDate;

    // Пустой конструктор нужен JPA.
    protected Supply() {
    }

    public Supply(String number, LocalDate supplyDate) {
        this.number = number;
        this.supplyDate = supplyDate;
    }

    public Long getId() {
        return id;
    }

    public String getNumber() {
        return number;
    }

    public LocalDate getSupplyDate() {
        return supplyDate;
    }
}