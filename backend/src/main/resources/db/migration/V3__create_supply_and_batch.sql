-- поставка: документ с номером и датой.
CREATE TABLE supply (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    number      VARCHAR(50) NOT NULL UNIQUE,
    supply_date DATE        NOT NULL
);

-- партия: конкретная порция продукта из поставки со своим сроком годности.
-- remaining_quantity уменьшается при заказах (списание по FIFO).
CREATE TABLE batch (
    id                 BIGINT AUTO_INCREMENT PRIMARY KEY,
    supply_id          BIGINT NOT NULL,
    product_id         BIGINT NOT NULL,
    initial_quantity   INT    NOT NULL CHECK (initial_quantity > 0),
    remaining_quantity INT    NOT NULL CHECK (remaining_quantity >= 0),
    shelf_life_days    INT    NOT NULL CHECK (shelf_life_days > 0),
    expires_at         DATE   NOT NULL,
    CONSTRAINT fk_batch_supply  FOREIGN KEY (supply_id)  REFERENCES supply (id),
    CONSTRAINT fk_batch_product FOREIGN KEY (product_id) REFERENCES product (id)
);