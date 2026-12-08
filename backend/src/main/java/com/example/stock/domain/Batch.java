package com.example.stock.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.LocalDate;

// Партия: конкретная порция продукта из одной поставки.
// remainingQuantity уменьшается при заказах, по нему считаем остатки и списываем по FIFO.
@Entity
@Table(name = "batch")
public class Batch {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "supply_id", nullable = false)
    private Supply supply;

    @ManyToOne
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(name = "initial_quantity", nullable = false)
    private int initialQuantity;

    @Column(name = "remaining_quantity", nullable = false)
    private int remainingQuantity;

    @Column(name = "shelf_life_days", nullable = false)
    private int shelfLifeDays;

    @Column(name = "expires_at", nullable = false)
    private LocalDate expiresAt;

    // Пустой конструктор нужен JPA.
    protected Batch() {
    }

    // Новая партия сразу полностью на складе, поэтому remainingQuantity = quantity.
    public Batch(Supply supply, Product product, int quantity, int shelfLifeDays, LocalDate expiresAt) {
        this.supply = supply;
        this.product = product;
        this.initialQuantity = quantity;
        this.remainingQuantity = quantity;
        this.shelfLifeDays = shelfLifeDays;
        this.expiresAt = expiresAt;
    }

    public Long getId() {
        return id;
    }

    public Supply getSupply() {
        return supply;
    }

    public Product getProduct() {
        return product;
    }

    public int getInitialQuantity() {
        return initialQuantity;
    }

    public int getRemainingQuantity() {
        return remainingQuantity;
    }

    public int getShelfLifeDays() {
        return shelfLifeDays;
    }

    public LocalDate getExpiresAt() {
        return expiresAt;
    }

    // Списание при заказе. Нельзя списать больше, чем осталось в партии.
    public void takeQuantity(int quantity) {
        if (quantity <= 0 || quantity > remainingQuantity) {
            throw new IllegalStateException(
                    "Нельзя списать " + quantity + " из партии с остатком " + remainingQuantity);
        }
        this.remainingQuantity -= quantity;
    }
}