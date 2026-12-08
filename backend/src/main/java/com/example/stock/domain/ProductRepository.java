package com.example.stock.domain;

import org.springframework.data.jpa.repository.JpaRepository;

// Репозиторий даёт готовые методы: findAll, findById, save и другие.
// SQL писать не нужно, Spring сделает это сам.
public interface ProductRepository extends JpaRepository<Product, Long> {
}