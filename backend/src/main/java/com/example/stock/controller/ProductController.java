package com.example.stock.controller;

import com.example.stock.domain.ProductRepository;
import com.example.stock.dto.ProductDto;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Контроллер принимает HTTP-запросы и отвечает JSON-ом.
// Пока он умеет только одно: отдать список всех продуктов.
@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductRepository productRepository;

    public ProductController(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @GetMapping
    public List<ProductDto> getAll() {
        return productRepository.findAll().stream()
                .map(p -> new ProductDto(p.getId(), p.getName(), p.getUnit()))
                .toList();
    }
}