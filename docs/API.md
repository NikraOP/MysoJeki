# API бэкенда «Учёт остатков»

Базовый адрес при локальном запуске: `http://localhost:8080`.

Все запросы и ответы в формате JSON. Поля в camelCase. Даты в формате `YYYY-MM-DD`, кроме `createdAt` у заказов: там дата и время `YYYY-MM-DDTHH:mm:ss`.

Интерактивная документация, когда сервер запущен: `http://localhost:8080/swagger-ui/index.html`.

Все ошибки приходят в одном формате:

```json
{
  "code": "КОД_ОШИБКИ",
  "message": "Понятное сообщение",
  "details": null
}
```

## Продукты

### GET /api/products

Список всех продуктов.

Ответ 200:

```json
[
  {"id": 1, "name": "Говядина", "unit": "г"}
]
```

## Остатки

### GET /api/stock

Остаток по каждому продукту. Просроченные партии входят в `totalQuantity`, но отдельно видны в `expiredQuantity`.

Ответ 200:

```json
[
  {
    "productId": 1,
    "name": "Говядина",
    "totalQuantity": 5850,
    "freshQuantity": 5000,
    "expiredQuantity": 850,
    "unit": "г"
  }
]
```

Поля:

- `totalQuantity` — весь остаток, равен `freshQuantity + expiredQuantity`;
- `freshQuantity` — годный остаток, срок не прошёл;
- `expiredQuantity` — просроченный остаток, его нужно списать.

В день окончания срока товар ещё годный.

## Партии

### GET /api/batches?expiringWithinDays=3

Партии с остатком больше 0, отсортированные по сроку: раньше истекающие идут первыми.

Параметр `expiringWithinDays` необязательный. Если он указан, вернутся только партии, у которых осталось не больше N дней. Просроченные партии тоже попадают в список.

Ответ 200:

```json
[
  {
    "batchId": 7,
    "productId": 1,
    "productName": "Говядина",
    "supplyNumber": "S-007",
    "supplyDate": "2026-12-08",
    "quantity": 850,
    "expiresAt": "2026-12-11",
    "daysLeft": 3,
    "expired": false
  }
]
```

Поля:

- `batchId` — номер партии;
- `productId`, `productName` — продукт партии;
- `supplyNumber` — номер накладной, из которой пришла партия;
- `supplyDate` — дата поставки;
- `quantity` — остаток в партии;
- `expiresAt` — дата окончания срока;
- `daysLeft` — дни от сегодня до `expiresAt`, может быть отрицательным;
- `expired` — `true`, если `daysLeft < 0`.

Ошибка 400 `INVALID_PARAMETER`, если `expiringWithinDays` не число или отрицательный:

```json
{
  "code": "INVALID_PARAMETER",
  "message": "Количество дней не может быть отрицательным",
  "details": {
    "expiringWithinDays": -1
  }
}
```

## Поставки

### POST /api/supplies

Создаёт поставку и её партии. Каждый продукт получает свою партию со сроком годности, который считается от `supplyDate`.

Запрос:

```json
{
  "number": "S-001",
  "supplyDate": "2026-12-08",
  "items": [
    {"productId": 1, "quantity": 5000, "shelfLifeDays": 7},
    {"productId": 2, "quantity": 3000, "shelfLifeDays": 3}
  ]
}
```

Ответ 201:

```json
{
  "supplyId": 1,
  "batches": [
    {"batchId": 1, "productId": 1, "quantity": 5000, "expiresAt": "2026-12-15"},
    {"batchId": 2, "productId": 2, "quantity": 3000, "expiresAt": "2026-12-11"}
  ]
}
```

Ошибки:

- 409 `SUPPLY_NUMBER_EXISTS` — поставка с таким номером уже есть;
- 400 `PRODUCT_NOT_FOUND` — в `details` список неизвестных `productId`;
- 400 `VALIDATION_ERROR` — в `details` поле и текст, например `"items[0].quantity": "должно быть больше 0"`.

### GET /api/supplies

История поставок: все поставки, новые сверху (по дате поставки, при одинаковой дате выше та, что создана позже). Пустой список `[]`, если поставок нет.

В каждой позиции `quantity` — исходное количество партии при поставке, а не текущий остаток. Текущий остаток смотрите в `/api/batches` и `/api/stock`.

Ответ 200:

```json
[
  {
    "supplyId": 2,
    "number": "S-002",
    "supplyDate": "2026-12-09",
    "items": [
      {"productId": 1, "productName": "Говядина", "quantity": 5000, "shelfLifeDays": 7, "expiresAt": "2026-12-16"},
      {"productId": 2, "productName": "Свинина", "quantity": 3000, "shelfLifeDays": 3, "expiresAt": "2026-12-12"}
    ]
  },
  {
    "supplyId": 1,
    "number": "S-001",
    "supplyDate": "2026-12-08",
    "items": [
      {"productId": 1, "productName": "Говядина", "quantity": 5000, "shelfLifeDays": 7, "expiresAt": "2026-12-15"}
    ]
  }
]
```

## Блюда

### GET /api/dishes

Все блюда с признаком доступности. Если чего-то не хватает, в `missingIngredients` перечислены продукты.

`maxPortions` — сколько порций блюда можно приготовить из непросроченных остатков. Считается по самому узкому ингредиенту. Если хотя бы одного продукта не хватает на порцию, `maxPortions` равен `0`. Блюдо без состава тоже получает `0`.

Ответ 200:

```json
[
  {
    "dishId": 1,
    "name": "Фрикадельки в сливочном соусе с грибами",
    "available": true,
    "maxPortions": 3,
    "missingIngredients": []
  },
  {
    "dishId": 2,
    "name": "Курица с грибами",
    "available": false,
    "maxPortions": 0,
    "missingIngredients": [
      {"productId": 3, "name": "Курица", "required": 200, "available": 0}
    ]
  }
]
```

Поля `missingIngredients`:

- `required` — сколько нужно на одну порцию;
- `available` — сколько есть непросроченного.

## Стоп-лист

### GET /api/stop-list

Только блюда, которые сейчас нельзя заказать. Формат такой же, как у `/api/dishes`, но в списке только `available: false`. Поле `maxPortions` тоже есть, для блюд из стоп-листа обычно равно `0`.

Пустой список `[]` означает, что стоп-листа нет.

## Заказы

### POST /api/orders

Заказ из одного или нескольких блюд. Продукты списываются по FIFO: сначала партии с более ранним сроком. Если чего-то не хватает хотя бы для одного блюда, заказ отклоняется целиком и остатки не меняются.

Запрос:

```json
{
  "items": [
    {"dishId": 1, "quantity": 1},
    {"dishId": 3, "quantity": 2}
  ]
}
```

Ограничения: `quantity` от 1 до 100, список не пустой, каждый элемент заполнен.

Ответ 201:

```json
{
  "orderId": 1,
  "items": [
    {"dishId": 1, "name": "Фрикадельки в сливочном соусе с грибами", "quantity": 1},
    {"dishId": 3, "name": "Мясо с картофельными дольками", "quantity": 2}
  ]
}
```

Ошибки:

- 409 `INSUFFICIENT_INGREDIENTS` — в `details` список продуктов, которых не хватает, с полями `productId`, `name`, `required`, `available`;
- 400 `DISH_NOT_FOUND` — в `details` список неизвестных `dishId`;
- 409 `DISH_WITHOUT_RECIPE` — у блюда нет состава;
- 400 `VALIDATION_ERROR` — пустой заказ, `null` в списке, `quantity` вне диапазона;
- 503 `ORDERS_BUSY` — заказы обрабатываются слишком долго, попробуйте позже.

### GET /api/orders

История заказов: все заказы, новые сверху. Пустой список `[]`, если заказов нет.

`createdAt` — дата и время создания заказа, например `2026-12-10T04:30:00`.

Ответ 200:

```json
[
  {
    "orderId": 2,
    "createdAt": "2026-12-10T04:30:00",
    "items": [
      {"dishId": 1, "name": "Фрикадельки в сливочном соусе с грибами", "quantity": 1},
      {"dishId": 3, "name": "Мясо с картофельными дольками", "quantity": 2}
    ]
  },
  {
    "orderId": 1,
    "createdAt": "2026-12-09T18:15:00",
    "items": [
      {"dishId": 2, "name": "Курица с грибами", "quantity": 1}
    ]
  }
]
```

## Коды ошибок

| HTTP | code | Когда |
|---|---|---|
| 400 | VALIDATION_ERROR | поле не прошло проверку, см. `details` |
| 400 | BAD_JSON | тело не JSON или пустое |
| 400 | INVALID_PARAMETER | параметр адреса неправильного типа или отрицательный |
| 400 | PRODUCT_NOT_FOUND | в поставке неизвестный продукт |
| 400 | DISH_NOT_FOUND | в заказе неизвестное блюдо |
| 404 | NOT_FOUND | такого адреса нет |
| 405 | METHOD_NOT_ALLOWED | метод не поддерживается, например POST на `/api/stop-list` |
| 409 | SUPPLY_NUMBER_EXISTS | номер поставки уже есть |
| 409 | INSUFFICIENT_INGREDIENTS | не хватает продуктов для заказа |
| 409 | DISH_WITHOUT_RECIPE | у блюда нет состава |
| 409 | DATA_CONFLICT | конфликт данных при одновременных запросах |
| 500 | INTERNAL_ERROR | непредвиденная ошибка, подробности в логе сервера |
| 503 | ORDERS_BUSY | очередь заказов не освободилась за 5 секунд |

## Важные правила

- Просроченные партии видны в `/api/stock` и `/api/batches` (`expired: true`), но в блюдах и заказах не используются.
- Заказ атомарный: либо весь заказ, либо ничего.
- FIFO: сначала партии с более ранним `expiresAt`, при равенстве с меньшим `batchId`.
- Остатки и блюда пересчитываются сразу после заказа и поставки.
- Данные хранятся в памяти. После перезапуска сервера остатков нет, поставки нужно создать заново.