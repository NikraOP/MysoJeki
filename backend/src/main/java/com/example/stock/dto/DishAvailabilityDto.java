package com.example.stock.dto;

import java.util.List;

// Доступность блюда: можно ли его приготовить сейчас, сколько порций можно сделать
// и каких продуктов не хватает.
// maxPortions = 0 значит, что хотя бы одного продукта не хватает на порцию.
public record DishAvailabilityDto(
        Long dishId,
        String name,
        boolean available,
        int maxPortions,
        List<MissingIngredient> missingIngredients
) {

    // Продукт, которого не хватает.
    // required — сколько нужно на одну порцию, available — сколько можно использовать сейчас.
    public record MissingIngredient(
            Long productId,
            String name,
            int required,
            int available
    ) {
    }
}