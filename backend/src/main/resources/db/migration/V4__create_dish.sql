CREATE TABLE dish (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE dish_ingredient (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    dish_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    CONSTRAINT fk_dish_ingredient_dish FOREIGN KEY (dish_id) REFERENCES dish (id),
    CONSTRAINT fk_dish_ingredient_product FOREIGN KEY (product_id) REFERENCES product (id),
    CONSTRAINT uq_dish_ingredient UNIQUE (dish_id, product_id)
);