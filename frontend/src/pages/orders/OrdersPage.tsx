import { useMemo, useState } from 'react'
import { getDishMeta, mapApiDishes } from '@/entities/dish'
import type { OrderDishLine, OrderRecord } from '@/entities/order'
import { useWarehouse } from '@/entities/product'
import { AsyncState, PageHeader } from '@/shared/ui'
import './OrdersPage.scss'

function formatNowTimestamp(): string {
  const now = new Date()
  const dd = String(now.getDate()).padStart(2, '0')
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const yyyy = now.getFullYear()
  const hh = String(now.getHours()).padStart(2, '0')
  const min = String(now.getMinutes()).padStart(2, '0')
  return `${dd}.${mm}.${yyyy}, ${hh}:${min}`
}

function formatOrderCreatedAt(iso: string): string {
  const [datePart, timePart] = iso.split('T')
  if (!datePart || !timePart) return iso
  const [y, m, d] = datePart.split('-')
  return `${d}.${m}.${y}, ${timePart.slice(0, 5)}`
}

export function OrdersPage() {
  const {
    products,
    dishes,
    serverOrders,
    rejectedOrders,
    isLoading,
    error,
    refresh,
    placeOrder,
    addRejectedOrder,
  } = useWarehouse()
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [lastOrder, setLastOrder] = useState<OrderRecord | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const orders: OrderRecord[] = useMemo(() => {
    const mappedServer: OrderRecord[] = serverOrders.map((order) => {
      const items: OrderDishLine[] = order.items.map((item) => ({
        dishId: String(item.dishId),
        dishName: item.name,
        quantity: item.quantity,
        price: getDishMeta(item.dishId).price,
      }))
      const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
      return {
        id: `srv-${order.orderId}`,
        number: `Заказ #${order.orderId}`,
        createdAt: formatOrderCreatedAt(order.createdAt),
        status: 'accepted',
        items,
        totalPrice: total,
        reason: null,
        shortages: [],
      }
    })
    return [...rejectedOrders, ...mappedServer]
  }, [rejectedOrders, serverOrders])

  const unitByProduct = useMemo(
    () => new Map(products.map((p) => [p.id, p.unit])),
    [products],
  )

  const mappedDishes = useMemo(
    () => mapApiDishes(dishes, unitByProduct),
    [dishes, unitByProduct],
  )

  const selectedLines: OrderDishLine[] = useMemo(() => {
    const lines: OrderDishLine[] = []
    for (const dish of mappedDishes) {
      const qty = quantities[dish.id] ?? 0
      if (qty > 0) {
        lines.push({
          dishId: dish.id,
          dishName: dish.name,
          quantity: qty,
          price: dish.price,
        })
      }
    }
    return lines
  }, [mappedDishes, quantities])

  const totalPrice = useMemo(
    () => selectedLines.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [selectedLines],
  )

  const totalPortions = useMemo(
    () => selectedLines.reduce((sum, item) => sum + item.quantity, 0),
    [selectedLines],
  )

  const stats = useMemo(
    () => ({
      accepted: orders.filter((o) => o.status === 'accepted').length,
      rejected: orders.filter((o) => o.status === 'rejected').length,
    }),
    [orders],
  )

  const changeQty = (dishId: string, delta: number) => {
    setQuantities((prev) => {
      const nextQty = Math.max(0, Math.min(100, (prev[dishId] ?? 0) + delta))
      if (nextQty === 0) {
        const rest = { ...prev }
        delete rest[dishId]
        return rest
      }
      return { ...prev, [dishId]: nextQty }
    })
  }

  const handleSubmitOrder = async () => {
    if (selectedLines.length === 0 || isSubmitting) return

    setIsSubmitting(true)
    try {
      const result = await placeOrder(
        selectedLines.map((line) => ({
          dishId: line.dishId,
          quantity: line.quantity,
        })),
      )

      const createdAt = formatNowTimestamp()
      const record: OrderRecord = result.ok
        ? {
            id: `ord-${Date.now()}`,
            number: `Заказ #${result.orderId}`,
            createdAt,
            status: 'accepted',
            items: selectedLines,
            totalPrice,
            reason: null,
            shortages: [],
          }
        : {
            id: `ord-${Date.now()}`,
            number: 'Проверка заказа',
            createdAt,
            status: 'rejected',
            items: selectedLines,
            totalPrice,
            reason: result.reason,
            shortages: result.shortages,
          }

      if (!result.ok) {
        addRejectedOrder(record)
      }
      setLastOrder(record)

      if (result.ok) {
        setQuantities({})
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="orders-page">
      <PageHeader
        title="Заказы"
        subtitle={'Оформление заказов, проверка ингредиентов и\u00A0списание со\u00A0склада по\u00A0FIFO'}
        actions={
          !isLoading && !error ? (
            <div className="orders-page__stats" aria-label="Статистика заказов">
              <span className="orders-page__stat orders-page__stat--ok">
                <strong>{stats.accepted}</strong> оформлено
              </span>
              <span className="orders-page__stat orders-page__stat--danger">
                <strong>{stats.rejected}</strong> отклонено
              </span>
            </div>
          ) : null
        }
      />

      {isLoading || error ? (
        <AsyncState isLoading={isLoading} error={error} onRetry={() => void refresh()} />
      ) : (
        <>
          {lastOrder && (
            <section
              className={`order-result order-result--${lastOrder.status}`}
              aria-live="polite"
            >
              <div className="order-result__head">
                <div>
                  <span className="order-result__tag">
                    {lastOrder.status === 'accepted' ? 'Заказ оформлен' : 'Отказ в оформлении'}
                  </span>
                  <h2 className="order-result__title">
                    {lastOrder.number} / {lastOrder.createdAt} / {lastOrder.totalPrice}{'\u00A0'}₽
                  </h2>
                  <p className="order-result__sub">
                    {lastOrder.status === 'accepted'
                      ? 'Продукты списаны со\u00A0склада по\u00A0FIFO. Остатки и\u00A0стоп-лист обновлены.'
                      : lastOrder.reason}
                  </p>
                </div>

                <div className="order-result__actions">
                  {lastOrder.status === 'accepted' ? (
                    <>
                      <a className="order-result__link" href="#/inventory">
                        Остатки склада
                      </a>
                      <a className="order-result__link order-result__link--ghost" href="#/dishes">
                        Меню и{'\u00A0'}стоп-лист
                      </a>
                    </>
                  ) : (
                    <a className="order-result__link order-result__link--danger" href="#/deliveries">
                      Оформить поставку
                    </a>
                  )}
                  <button
                    type="button"
                    className="order-result__close"
                    onClick={() => setLastOrder(null)}
                  >
                    Скрыть
                  </button>
                </div>
              </div>

              {lastOrder.status === 'accepted' ? (
                <ul className="order-result__list">
                  {lastOrder.items.map((item) => (
                    <li key={item.dishId} className="order-result__row">
                      <span className="order-result__row-name">{item.dishName}</span>
                      <span className="order-result__row-qty">{item.quantity}{'\u00A0'}порц.</span>
                      <span className="order-result__row-meta">
                        {item.price * item.quantity}{'\u00A0'}₽
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                lastOrder.shortages.length > 0 && (
                  <ul className="order-result__list">
                    {lastOrder.shortages.map((item) => (
                      <li key={item.productId} className="order-result__row">
                        <span className="order-result__row-name">{item.productName}</span>
                        <span className="order-result__row-meta">
                          нужно {item.required}{'\u00A0'}{item.unit}, годно {item.available}{'\u00A0'}{item.unit}
                        </span>
                        <span className="order-result__row-shortage">
                          не{'\u00A0'}хватает {item.shortage}{'\u00A0'}{item.unit}
                        </span>
                      </li>
                    ))}
                  </ul>
                )
              )}
            </section>
          )}

          <div className="orders-workspace">
            <section className="orders-menu" aria-label="Выбор блюд для заказа">
              <div className="orders-menu__head">
                <h2 className="orders-menu__title">Выбор блюд</h2>
                <span className="orders-menu__hint">
                  Можно добавить позиции из{'\u00A0'}стоп-листа для{'\u00A0'}проверки отказа
                </span>
              </div>

              <div className="orders-menu__list">
                {mappedDishes.map((dish) => {
                  const qty = quantities[dish.id] ?? 0
                  return (
                    <article
                      key={dish.id}
                      className={`order-dish${!dish.available ? ' is-stop' : ''}${qty > 0 ? ' is-selected' : ''}`}
                    >
                      <div className="order-dish__info">
                        <img
                          className="order-dish__thumb"
                          src={dish.image}
                          alt={dish.name}
                          loading="lazy"
                          decoding="async"
                        />
                        <div className="order-dish__text">
                          <div className="order-dish__badges">
                            <span
                              className={`order-dish__status${dish.available ? ' is-ok' : ' is-stop'}`}
                            >
                              {dish.available ? 'Доступно к\u00A0заказу' : 'В стоп-листе'}
                            </span>
                          </div>
                          <h3 className="order-dish__name">{dish.name}</h3>
                          <p className="order-dish__meta">
                            {dish.weight} / {dish.price}{'\u00A0'}₽
                          </p>
                        </div>
                      </div>

                      <div className="order-dish__counter" aria-label={`Количество для ${dish.name}`}>
                        <button
                          type="button"
                          className="order-dish__step"
                          onClick={() => changeQty(dish.id, -1)}
                          disabled={qty === 0 || isSubmitting}
                          aria-label={`Уменьшить количество: ${dish.name}`}
                        >
                          −
                        </button>
                        <span className="order-dish__qty">{qty}</span>
                        <button
                          type="button"
                          className="order-dish__step"
                          onClick={() => changeQty(dish.id, 1)}
                          disabled={qty >= 100 || isSubmitting}
                          aria-label={`Увеличить количество: ${dish.name}`}
                        >
                          +
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>

            <aside className="order-summary" aria-label="Текущий заказ">
              <h2 className="order-summary__title">Текущий заказ</h2>

              {selectedLines.length === 0 ? (
                <p className="order-summary__empty">
                  Выберите блюда из{'\u00A0'}списка, чтобы проверить ингредиенты и{'\u00A0'}оформить заказ.
                </p>
              ) : (
                <>
                  <ul className="order-summary__lines">
                    {selectedLines.map((line) => (
                      <li key={line.dishId} className="order-summary__line">
                        <span className="order-summary__line-name">
                          {line.dishName} × {line.quantity}
                        </span>
                        <span className="order-summary__line-sum">
                          {line.price * line.quantity}{'\u00A0'}₽
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="order-summary__total">
                    <span>Итого ({totalPortions}{'\u00A0'}порц.)</span>
                    <strong>{totalPrice}{'\u00A0'}₽</strong>
                  </div>
                </>
              )}

              <div className="order-summary__actions">
                <button
                  type="button"
                  className="order-summary__submit"
                  disabled={selectedLines.length === 0 || isSubmitting}
                  onClick={() => void handleSubmitOrder()}
                >
                  {isSubmitting ? 'Проверяем...' : 'Оформить заказ'}
                </button>
                <button
                  type="button"
                  className="order-summary__clear"
                  disabled={selectedLines.length === 0 || isSubmitting}
                  onClick={() => setQuantities({})}
                >
                  Очистить
                </button>
              </div>
            </aside>
          </div>

          {orders.length > 0 && (
            <section className="orders-history" aria-label="Журнал заказов">
              <div className="orders-history__head">
                <h2 className="orders-history__title">История заказов</h2>
                <span className="orders-history__count">Всего: {orders.length}</span>
              </div>

              <div className="orders-history__list">
                {orders.map((order) => (
                  <article
                    key={order.id}
                    className={`order-history-card order-history-card--${order.status}`}
                  >
                    <div className="order-history-card__head">
                      <div className="order-history-card__title">
                        <strong>{order.number}</strong>
                        <span>{order.createdAt}</span>
                        <span
                          className={`order-history-card__badge order-history-card__badge--${order.status}`}
                        >
                          {order.status === 'accepted' ? 'Оформлен' : 'Отказ'}
                        </span>
                      </div>
                      <strong className="order-history-card__price">{order.totalPrice}{'\u00A0'}₽</strong>
                    </div>

                    <p className="order-history-card__items">
                      {order.items.map((item) => `${item.dishName} × ${item.quantity}`).join(', ')}
                    </p>

                    {order.status === 'rejected' && order.reason && (
                      <p className="order-history-card__reason">
                        {order.reason}
                        {order.shortages.length > 0
                          ? `: ${order.shortages
                              .map((s) => `${s.productName} (${s.shortage}\u00A0${s.unit})`)
                              .join(', ')}`
                          : ''}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
