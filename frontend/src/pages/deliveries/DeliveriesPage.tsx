import { useMemo, useState } from 'react'
import {
  ExpiryBadge,
  formatDateRu,
  formatQty,
  getDaysLeft,
  getExpiryStatus,
  getNextDeliveryNumber,
  useWarehouse,
  type CreateDeliveryInput,
  type DeliveryRecord,
} from '@/entities/product'
import { AddDeliveryForm } from '@/features/add-delivery'
import { AsyncState, PageHeader } from '@/shared/ui'
import './DeliveriesPage.scss'

export function DeliveriesPage() {
  const {
    products,
    batches,
    deliveries,
    isLoading,
    error,
    refresh,
    addDelivery,
  } = useWarehouse()
  const [lastCreated, setLastCreated] = useState<DeliveryRecord | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products],
  )

  const suggestedNumber = useMemo(
    () => getNextDeliveryNumber(deliveries),
    [deliveries],
  )

  const handleCreate = async (input: CreateDeliveryInput) => {
    setIsSubmitting(true)
    try {
      const created = await addDelivery(input)
      setLastCreated(created)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="deliveries-page">
      <PageHeader
        title="Поставки"
        subtitle={'Регистрация входящих поставок и\u00A0заведение партий продуктов'}
        actions={
          !isLoading && !error ? (
            <div className="deliveries-page__summary">
              <span className="deliveries-page__pill">
                <strong>{deliveries.length}</strong> поставок за{'\u00A0'}смену
              </span>
              <span className="deliveries-page__pill">
                <strong>{batches.length}</strong> партий на{'\u00A0'}складе
              </span>
            </div>
          ) : null
        }
      />

      {isLoading || error ? (
        <AsyncState isLoading={isLoading} error={error} onRetry={() => void refresh()} />
      ) : (
        <>
          <AddDeliveryForm
            products={products}
            suggestedNumber={suggestedNumber}
            isSubmitting={isSubmitting}
            onSubmit={handleCreate}
          />

          {lastCreated && (
            <section className="delivery-result" aria-live="polite">
              <div className="delivery-result__head">
                <div>
                  <span className="delivery-result__tag">Поставка принята</span>
                  <h2 className="delivery-result__title">
                    {lastCreated.deliveryNumber} от{'\u00A0'}
                    {formatDateRu(lastCreated.receivedAt)}
                  </h2>
                  <p className="delivery-result__sub">
                    Добавлено партий: {lastCreated.batches.length}. Остатки на{'\u00A0'}складе обновлены.
                  </p>
                </div>
                <div className="delivery-result__actions">
                  <a className="delivery-result__link" href="#/inventory">
                    Открыть в{'\u00A0'}остатках
                  </a>
                  <button
                    type="button"
                    className="delivery-result__close"
                    onClick={() => setLastCreated(null)}
                    aria-label="Скрыть результат"
                  >
                    Скрыть
                  </button>
                </div>
              </div>

              <ul className="delivery-result__items">
                {lastCreated.batches.map((batch) => {
                  const product = productMap.get(batch.productId)
                  const daysLeft = getDaysLeft(batch.expiresAt)
                  const status = getExpiryStatus(daysLeft)
                  return (
                    <li key={batch.id} className="delivery-result__item">
                      <span className="delivery-result__item-name">
                        {product?.name ?? batch.productId}
                      </span>
                      <span className="delivery-result__item-qty">
                        {formatQty(batch.quantity, product?.unit ?? 'г')}
                      </span>
                      <span className="delivery-result__item-date">
                        до {formatDateRu(batch.expiresAt)}
                      </span>
                      <ExpiryBadge daysLeft={daysLeft} status={status} />
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {deliveries.length > 0 && (
            <section className="deliveries-history" aria-label="Журнал поставок">
              <div className="deliveries-history__head">
                <h2 className="deliveries-history__title">Принятые за смену</h2>
                <span className="deliveries-history__count">Всего: {deliveries.length}</span>
              </div>

              <div className="deliveries-history__list">
                {deliveries.map((delivery) => {
                  const isRecent = lastCreated?.id === delivery.id
                  return (
                    <article
                      key={delivery.id}
                      className={`delivery-card${isRecent ? ' is-recent' : ''}`}
                    >
                      <div className="delivery-card__head">
                        <div className="delivery-card__title-wrap">
                          <h3 className="delivery-card__number">{delivery.deliveryNumber}</h3>
                          {isRecent && <span className="delivery-card__new">Новая</span>}
                        </div>
                        <div className="delivery-card__meta">
                          <span>Принята {formatDateRu(delivery.receivedAt)}</span>
                          <span>Партий: {delivery.batches.length}</span>
                        </div>
                      </div>

                      <ul className="delivery-card__batches">
                        {delivery.batches.map((batch) => {
                          const product = productMap.get(batch.productId)
                          const daysLeft = getDaysLeft(batch.expiresAt)
                          const status = getExpiryStatus(daysLeft)
                          return (
                            <li key={batch.id} className="delivery-card__batch">
                              <div className="delivery-card__product">
                                {product && (
                                  <img
                                    className="delivery-card__thumb"
                                    src={product.image}
                                    alt={product.name}
                                    loading="lazy"
                                    decoding="async"
                                  />
                                )}
                                <span className="delivery-card__name">
                                  {product?.name ?? batch.productId}
                                </span>
                              </div>
                              <span className="delivery-card__qty">
                                {formatQty(batch.quantity, product?.unit ?? 'г')}
                              </span>
                              <span className="delivery-card__exp">
                                до {formatDateRu(batch.expiresAt)}
                              </span>
                              <ExpiryBadge daysLeft={daysLeft} status={status} />
                            </li>
                          )
                        })}
                      </ul>
                    </article>
                  )
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
