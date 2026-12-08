-- Продукты: шампиньоны становятся грибами.
UPDATE product SET name = 'Грибы' WHERE id = 5;

-- Блюда 1-4: новые названия.
UPDATE dish SET name = 'Фрикадельки в сливочном соусе с грибами' WHERE id = 1;
UPDATE dish SET name = 'Курица с грибами' WHERE id = 2;
UPDATE dish SET name = 'Мясо с картофельными дольками' WHERE id = 3;
UPDATE dish SET name = 'Рёбра в соусе' WHERE id = 4;

-- Новые блюда 5-7.
INSERT INTO dish (id, name) VALUES (5, 'Котлеты с пюре');
INSERT INTO dish (id, name) VALUES (6, 'Мясное рагу');
INSERT INTO dish (id, name) VALUES (7, 'Мясной рулет с сыром');

-- Удаляем весь старый состав блюд 1-7 (в том числе строки из V5),
-- чтобы вставка ниже не дала дубликатов по паре блюдо + продукт.
DELETE FROM dish_ingredient WHERE dish_id IN (1, 2, 3, 4, 5, 6, 7);

-- Новый состав блюд 1-7.
INSERT INTO dish_ingredient (dish_id, product_id, quantity) VALUES
    (1, 1, 150), (1, 5, 100), (1, 9, 100), (1, 6, 50),
    (2, 3, 200), (2, 5, 100), (2, 9, 100),
    (3, 2, 200), (3, 4, 250), (3, 6, 30),
    (4, 2, 300), (4, 8, 100), (4, 6, 40),
    (5, 1, 150), (5, 4, 250), (5, 9, 50), (5, 6, 30),
    (6, 1, 200), (6, 4, 150), (6, 7, 80), (6, 6, 50),
    (7, 1, 200), (7, 2, 100), (7, 10, 50), (7, 8, 50), (7, 6, 30);