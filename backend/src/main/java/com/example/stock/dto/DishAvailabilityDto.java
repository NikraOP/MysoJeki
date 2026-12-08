package com.example.stock.dto;

import java.util.List;

// Доступность блюда: можно ли его приготовить сейчас и каких продуктов не хватает.
public record DishAvailabilityDto(
        Long dishId,
        String name,
        boolean available,
        List<MissingIngredient> missingIngredients
) {

    // Продукт, которого не хватает.
    // required — сколько нужно на порцию, available — сколько можно использовать сейчас.
    public record MissingIngredient(
            Long productId,
            String name,
            int required,
            int available
    ) {
    }
}