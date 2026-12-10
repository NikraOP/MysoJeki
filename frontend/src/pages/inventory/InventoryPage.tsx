import { useMemo, useState } from 'react'
import {
  buildProductSummaries,
  CATEGORY_LABELS,
  ExpiryBadge,
  formatDateRu,
  formatQty,
  STATUS_RANK,
  useWarehouse,
  type BatchWithMeta,
  type ProductSummary,
} from '@/entities/product'
import {
  InventoryFilters,
  type InventoryFilterState,
  type StatusCounts,
} from '@/features/inventory-filter'
import { AsyncState, PageHeader } from '@/shared/ui'
import './InventoryPage.scss'

const INITIAL_FILTERS: InventoryFilterState = {
  query: '',
  status: 'all',
  category: 'all',
  view: 'products',
}

interface FlatBatchRow {
  product: ProductSummary
  batch: BatchWithMeta
}

export function InventoryPage() {
  const { products, batches, isLoading, error, refresh, writeOffBatch } = useWarehouse()
  const [filters, setFilters] = useState<InventoryFilterState>(INITIAL_FILTERS)
  const [writingOffId, setWritingOffId] = useState<string | null>(null)
  const [writeOffNotice, setWriteOffNotice] = useState<{ ok: boolean; text: string } | null>(
    null,
  )

  const summaries = useMemo(
    () =>
      buildProductSummaries(products, batches).sort(
        (a, b) => STATUS_RANK[a.worstStatus] - STATUS_RANK[b.worstStatus],
      ),
    [products, batches],
  )

  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set())

  const stats = useMemo(() => {
    let totalBatches = 0
    let expiredProducts = 0
    let expiringProducts = 0

    for (const item of summaries) {
      totalBatches += item.batches.length
      if (item.worstStatus === 'expired') expiredProducts += 1
      if (item.worstStatus === 'expiring') expiringProducts += 1
    }

    return {
      totalProducts: summaries.length,
      totalBatches,
      expiredProducts,
      expiringProducts,
    }
  }, [summaries])

  const statusCounts: StatusCounts = useMemo(() => {
    if (filters.view === 'batches') {
      const all = summaries.flatMap((s) => s.batches)
      return {
        all: all.length,
        expired: all.filter((b) => b.status === 'expired').length,
        expiring: all.filter((b) => b.status === 'expiring').length,
        ok: all.filter((b) => b.status === 'ok').length,
      }
    }

    return {
      all: summaries.length,
      expired: summaries.filter((s) => s.worstStatus === 'expired').length,
      expiring: summaries.filter((s) => s.worstStatus === 'expiring').length,
      ok: summaries.filter((s) => s.worstStatus === 'ok').length,
    }
  }, [filters.view, summaries])

  const queryNorm = filters.query.trim().toLowerCase()

  const filteredProducts = useMemo(() => {
    return summaries.filter((product) => {
      if (filters.category !== 'all' && product.category !== filters.category) {
        return false
      }
      if (filters.status !== 'all' && product.worstStatus !== filters.status) {
        return false
      }
      if (!queryNorm) return true

      const nameMatch = product.name.toLowerCase().includes(queryNorm)
      const batchMatch = product.batches.some((b) =>
        b.deliveryNumber.toLowerCase().includes(queryNorm),
      )
      return nameMatch || batchMatch
    })
  }, [filters.category, filters.status, queryNorm, summaries])

  const filteredBatches: FlatBatchRow[] = useMemo(() => {
    const rows: FlatBatchRow[] = []

    for (const product of summaries) {
      if (filters.category !== 'all' && product.category !== filters.category) {
        continue
      }
      const productNameMatch = queryNorm
        ? product.name.toLowerCase().includes(queryNorm)
        : true

      for (const batch of product.batches) {
        if (filters.status !== 'all' && batch.status !== filters.status) {
          continue
        }
        if (queryNorm) {
          const batchMatch = batch.deliveryNumber.toLowerCase().includes(queryNorm)
          if (!productNameMatch && !batchMatch) continue
        }
        rows.push({ product, batch })
      }
    }

    return rows.sort((a, b) => a.batch.daysLeft - b.batch.daysLeft)
  }, [filters.category, filters.status, queryNorm, summaries])

  const toggleProduct = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const resetFilters = () => setFilters(INITIAL_FILTERS)

  const handleWriteOff = async (
    batchId: string,
    productName: string,
    unit: string,
    deliveryNumber: string,
  ) => {
    if (writingOffId) return
    setWritingOffId(batchId)
    setWriteOffNotice(null)
    try {
      const res = await writeOffBatch(batchId)
      setWriteOffNotice({
        ok: true,
        text: `Списано ${formatQty(res.writtenOffQuantity, unit)} (${productName}, ${deliveryNumber})`,
      })
    } catch (err) {
      setWriteOffNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Не удалось списать партию',
      })
    } finally {
      setWritingOffId(null)
    }
  }

  const hasResults =
    filters.view === 'products'
      ? filteredProducts.length > 0
      : filteredBatches.length > 0

  return (
    <div className="inventory-page">
      <PageHeader
        title="Остатки и партии"
        subtitle={'Складские запасы продуктов, сроки годности и\u00A0контроль просрочки'}
        actions={
          !isLoading && !error ? (
            <div className="inventory-page__stats" aria-label="Сводка по складу">
              <button
                type="button"
                className="inventory-page__stat"
                onClick={() => setFilters((f) => ({ ...f, status: 'all' }))}
              >
                <span className="inventory-page__stat-value">{stats.totalProducts}</span>
                <span className="inventory-page__stat-label">продуктов</span>
              </button>
              <button
                type="button"
                className="inventory-page__stat"
                onClick={() => setFilters((f) => ({ ...f, view: 'batches', status: 'all' }))}
              >
                <span className="inventory-page__stat-value">{stats.totalBatches}</span>
                <span className="inventory-page__stat-label">партий</span>
              </button>
              <button
                type="button"
                className="inventory-page__stat inventory-page__stat--warn"
                onClick={() => setFilters((f) => ({ ...f, status: 'expiring' }))}
              >
                <span className="inventory-page__stat-value">{stats.expiringProducts}</span>
                <span className="inventory-page__stat-label">истекают</span>
              </button>
              <button
                type="button"
                className="inventory-page__stat inventory-page__stat--danger"
                onClick={() => setFilters((f) => ({ ...f, status: 'expired' }))}
              >
                <span className="inventory-page__stat-value">{stats.expiredProducts}</span>
                <span className="inventory-page__stat-label">просрочено</span>
              </button>
            </div>
          ) : null
        }
      />

      {isLoading || error ? (
        <AsyncState isLoading={isLoading} error={error} onRetry={() => void refresh()} />
      ) : (
        <>
          {writeOffNotice && (
            <div
              className={`inventory-writeoff-banner inventory-writeoff-banner--${writeOffNotice.ok ? 'ok' : 'error'}`}
              role="status"
            >
              <span>{writeOffNotice.text}</span>
              <button
                type="button"
                className="inventory-writeoff-banner__close"
                onClick={() => setWriteOffNotice(null)}
              >
                Скрыть
              </button>
            </div>
          )}

          {batches.length === 0 && (
            <div className="inventory-page__notice">
              <div>
                <p className="inventory-page__empty-title">На складе пока нет партий</p>
                <p className="inventory-page__empty-text">
                  Оформите первую поставку, чтобы появились остатки и{'\u00A0'}сроки годности.
                </p>
              </div>
              <a className="inventory-page__reset-btn" href="#/deliveries">
                Оформить поставку
              </a>
            </div>
          )}

          <InventoryFilters
            value={filters}
            counts={statusCounts}
            onChange={setFilters}
          />

          {!hasResults ? (
            <div className="inventory-page__empty">
              <p className="inventory-page__empty-title">
                {batches.length === 0 && filters.view === 'batches'
                  ? 'Партий на складе пока нет'
                  : 'Ничего не найдено'}
              </p>
              <p className="inventory-page__empty-text">
                {batches.length === 0 && filters.view === 'batches'
                  ? 'Перейдите в раздел «Поставки», чтобы добавить продукты.'
                  : 'Попробуйте изменить запрос или\u00A0сбросить активные фильтры.'}
              </p>
              {batches.length === 0 && filters.view === 'batches' ? (
                <a className="inventory-page__reset-btn" href="#/deliveries">
                  Перейти к поставкам
                </a>
              ) : (
                <button
                  type="button"
                  className="inventory-page__reset-btn"
                  onClick={resetFilters}
                >
                  Сбросить фильтры
                </button>
              )}
            </div>
          ) : filters.view === 'products' ? (
            <div className="inventory-list">
              {filteredProducts.map((product) => {
                const isExpanded =
                  expandedIds.has(product.id) ||
                  product.worstStatus === 'expired' ||
                  Boolean(queryNorm)
                const isExpired = product.worstStatus === 'expired'

                return (
                  <article
                    key={product.id}
                    className={`inventory-item inventory-item--${product.worstStatus}`}
                  >
                    <div className="inventory-item__main">
                      <div className="inventory-item__product">
                        <div className="inventory-item__thumb">
                          <img
                            src={product.image}
                            alt={product.name}
                            loading="lazy"
                            decoding="async"
                          />
                        </div>
                        <div className="inventory-item__meta">
                          <h2 className="inventory-item__name">{product.name}</h2>
                          <span className="inventory-item__category">
                            {CATEGORY_LABELS[product.category]}
                          </span>
                        </div>
                      </div>

                      <div className="inventory-item__qty">
                        <span className="inventory-item__qty-main">
                          {formatQty(product.validQuantity, product.unit)}
                        </span>
                        <span className="inventory-item__qty-sub">
                          {isExpired
                            ? `списать: ${formatQty(product.expiredQuantity, product.unit)}`
                            : 'годный остаток'}
                        </span>
                      </div>

                      <div className="inventory-item__expiry">
                        {product.nearestDaysLeft !== null && product.nearestExpiry ? (
                          <>
                            <ExpiryBadge
                              daysLeft={product.nearestDaysLeft}
                              status={product.worstStatus}
                            />
                            <span className="inventory-item__expiry-date">
                              до {formatDateRu(product.nearestExpiry)}
                            </span>
                          </>
                        ) : (
                          <span className="inventory-item__expiry-date">Нет партий</span>
                        )}
                      </div>

                      <button
                        type="button"
                        className="inventory-item__toggle"
                        aria-expanded={isExpanded}
                        disabled={product.batches.length === 0}
                        onClick={() => toggleProduct(product.id)}
                      >
                        <span>Партии: {product.batches.length}</span>
                        <svg
                          className={`inventory-item__chevron${isExpanded ? ' is-open' : ''}`}
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="m6 9 6 6 6-6" />
                        </svg>
                      </button>
                    </div>

                    {isExpanded && product.batches.length > 0 && (
                      <div className="inventory-batches">
                        <div className="inventory-batches__head" aria-hidden="true">
                          <span>Партия / поставка</span>
                          <span>Приёмка</span>
                          <span>Количество</span>
                          <span>Годен до</span>
                          <span>Состояние</span>
                        </div>
                        {product.batches.map((batch) => (
                          <div
                            key={batch.id}
                            className={`inventory-batches__row inventory-batches__row--${batch.status}`}
                          >
                            <div className="inventory-batches__delivery">
                              <span className="inventory-batches__code">
                                {batch.deliveryNumber}
                              </span>
                              {batch.isFifoNext && (
                                <span className="inventory-batches__fifo">
                                  1-я в{'\u00A0'}списание
                                </span>
                              )}
                            </div>
                            <span className="inventory-batches__cell" data-label="Приёмка">
                              {batch.receivedAt ? formatDateRu(batch.receivedAt) : '—'}
                            </span>
                            <span
                              className="inventory-batches__cell inventory-batches__cell--strong"
                              data-label="Количество"
                            >
                              {formatQty(batch.quantity, product.unit)}
                            </span>
                            <span className="inventory-batches__cell" data-label="Годен до">
                              {formatDateRu(batch.expiresAt)}
                            </span>
                            <div className="inventory-batches__status">
                              <ExpiryBadge daysLeft={batch.daysLeft} status={batch.status} />
                              {batch.status === 'expired' && (
                                <button
                                  type="button"
                                  className="inventory-writeoff-btn"
                                  disabled={writingOffId === batch.id}
                                  onClick={() =>
                                    void handleWriteOff(
                                      batch.id,
                                      product.name,
                                      product.unit,
                                      batch.deliveryNumber,
                                    )
                                  }
                                >
                                  {writingOffId === batch.id ? 'Списываем...' : 'Списать'}
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          ) : (
            <div className="batch-list">
              <div className="batch-list__head" aria-hidden="true">
                <span>Продукт</span>
                <span>Партия / поставка</span>
                <span>Количество</span>
                <span>Годен до</span>
                <span>Состояние</span>
              </div>
              {filteredBatches.map(({ product, batch }) => (
                <div
                  key={batch.id}
                  className={`batch-list__row batch-list__row--${batch.status}`}
                >
                  <div className="batch-list__product">
                    <div className="batch-list__thumb">
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <div>
                      <div className="batch-list__name">{product.name}</div>
                      <div className="batch-list__cat">
                        {CATEGORY_LABELS[product.category]}
                      </div>
                    </div>
                  </div>

                  <div className="batch-list__delivery" data-label="Партия">
                    <span>{batch.deliveryNumber}</span>
                    {batch.isFifoNext && (
                      <span className="inventory-batches__fifo">1-я в{'\u00A0'}списание</span>
                    )}
                  </div>

                  <span className="batch-list__qty" data-label="Количество">
                    {formatQty(batch.quantity, product.unit)}
                  </span>

                  <span className="batch-list__date" data-label="Годен до">
                    {formatDateRu(batch.expiresAt)}
                  </span>

                  <div className="batch-list__status">
                    <ExpiryBadge daysLeft={batch.daysLeft} status={batch.status} />
                    {batch.status === 'expired' && (
                      <button
                        type="button"
                        className="inventory-writeoff-btn"
                        disabled={writingOffId === batch.id}
                        onClick={() =>
                          void handleWriteOff(
                            batch.id,
                            product.name,
                            product.unit,
                            batch.deliveryNumber,
                          )
                        }
                      >
                        {writingOffId === batch.id ? 'Списываем...' : 'Списать'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
