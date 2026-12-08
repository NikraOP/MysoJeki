-- Таблица продуктов: только сами продукты, без количества и сроков.
-- Количество и срок годности живут в партиях, их добавим отдельной миграцией.
CREATE TABLE product (
    id   BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    unit VARCHAR(20)  NOT NULL
);