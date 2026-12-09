import { useMemo, useState } from 'react'
import { mapApiDishes, type DishItem, type DishStockInfo } from '@/entities/dish'
import { buildProductSummaries, useWarehouse } from '@/entities/product'
import { AsyncState, PageHeader } from '@/shared/ui'
import './DishesPage.scss'

type DishFilter = 'all' | 'available' | 'stop'

const FILTER_OPTIONS: { key: DishFilter; label: string }[] = [
  { key: 'all', label: 'Все' },
  { key: 'available', label: 'Доступны' },
  { key: 'stop', label: 'Стоп-лист' },
]

function formatPortions(count: number): string {
  const mod100 = count % 100
  if (mod100 >= 11 && mod100 <= 14) return `${count}\u00A0порций`
  const mod10 = count % 10
  if (mod10 === 1) return `${count}\u00A0порцию`
  if (mod10 >= 2 && mod10 <= 4) return `${count}\u00A0порции`
  return `${count}\u00A0порций`
}

function matchesSearch(dish: DishItem, query: string): boolean {
  if (!query) return true
  if (dish.name.toLowerCase().includes(query)) return true
  if (dish.ingredients.some((ing) => ing.productName.toLowerCase().includes(query))) {
    return true
  }
  return dish.missingIngredients.some((ing) =>
    ing.productName.toLowerCase().includes(query),
  )
}

function getStopReason(dish: DishItem): string {
  if (dish.missingIngredients.length === 0) {
    return 'У блюда нет доступных ингредиентов'
  }
  const allZero = dish.missingIngredients.every((ing) => ing.available <= 0)
  return allZero
    ? 'На складе нет годных партий нужных продуктов'
    : 'Недостаточно годных ингредиентов на складе'
}

export function DishesPage() {
  const { products, batches, dishes, stopList, isLoading, error, refresh } = useWarehouse()
  const [filter, setFilter] = useState<DishFilter>('all')
  const [query, setQuery] = useState('')

  const unitByProduct = useMemo(
    () => new Map(products.map((p) => [p.id, p.unit])),
    [products],
  )

  const stockByProduct = useMemo(() => {
    const summaries = buildProductSummaries(products, batches)
    return new Map<string, DishStockInfo>(
      summaries.map((item) => [
        item.id,
        {
          name: item.name,
          unit: item.unit,
          validQuantity: item.validQuantity,
          nearestValidDaysLeft: item.nearestValidDaysLeft,
        },
      ]),
    )
  }, [products, batches])

  const mappedDishes = useMemo(
    () => mapApiDishes(dishes, unitByProduct, stockByProduct),
    [dishes, unitByProduct, stockByProduct],
  )

  const mappedStopList = useMemo(
    () => mapApiDishes(stopList, unitByProduct, stockByProduct),
    [stopList, unitByProduct, stockByProduct],
  )

  const counts = useMemo(
    () => ({
      all: mappedDishes.length,
      available: mappedDishes.filter((d) => d.available).length,
      stop: mappedStopList.length,
    }),
    [mappedDishes, mappedStopList],
  )

  const queryNorm = query.trim().toLowerCase()

  const visibleStopDishes = useMemo(
    () => mappedStopList.filter((d) => matchesSearch(d, queryNorm)),
    [mappedStopList, queryNorm],
  )

  const visibleAvailableDishes = useMemo(
    () => mappedDishes.filter((d) => d.available && matchesSearch(d, queryNorm)),
    [mappedDishes, queryNorm],
  )

  const showStopSection =
    (filter === 'all' || filter === 'stop') && visibleStopDishes.length > 0
  const showMenuSection =
    filter !== 'stop' && visibleAvailableDishes.length > 0
  const hasResults = showStopSection || showMenuSection

  return (
    <div className="dishes-page">
      <PageHeader
        title="Блюда и стоп-лист"
        subtitle={'Доступность меню ресторана, причины стоп-листа и\u00A0недостающие ингредиенты'}
        actions={
          !isLoading && !error ? (
            <div className="dishes-page__stats" aria-label="Сводка по меню">
              <button
                type="button"
                className="dishes-page__stat"
                onClick={() => setFilter('all')}
              >
                <span className="dishes-page__stat-value">{counts.all}</span>
                <span className="dishes-page__stat-label">блюд</span>
              </button>
              <button
                type="button"
                className="dishes-page__stat dishes-page__stat--ok"
                onClick={() => setFilter('available')}
              >
                <span className="dishes-page__stat-value">{counts.available}</span>
                <span className="dishes-page__stat-label">доступно</span>
              </button>
              <button
                type="button"
                className="dishes-page__stat dishes-page__stat--danger"
                onClick={() => setFilter('stop')}
              >
                <span className="dishes-page__stat-value">{counts.stop}</span>
                <span className="dishes-page__stat-label">в{'\u00A0'}стоп-листе</span>
              </button>
            </div>
          ) : null
        }
      />

      {isLoading || error ? (
        <AsyncState isLoading={isLoading} error={error} onRetry={() => void refresh()} />
      ) : (
        <>
          <section className="dishes-controls" aria-label="Поиск и фильтр блюд">
            <div className="dishes-controls__search">
              <svg
                className="dishes-controls__search-icon"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="search"
                className="dishes-controls__input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Поиск по названию блюда или недостающему продукту"
                aria-label="Поиск по блюду"
              />
              {query && (
                <button
                  type="button"
                  className="dishes-controls__clear"
                  onClick={() => setQuery('')}
                  aria-label="Очистить поиск"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>

            <div className="dishes-controls__tabs" role="group" aria-label="Фильтр доступности">
              {FILTER_OPTIONS.map((opt) => {
                const isActive = filter === opt.key
                return (
                  <button
                    key={opt.key}
                    type="button"
                    className={`dishes-controls__tab dishes-controls__tab--${opt.key}${isActive ? ' is-active' : ''}`}
                    onClick={() => setFilter(opt.key)}
                  >
                    <span>{opt.label}</span>
                    <span className="dishes-controls__tab-count">{counts[opt.key]}</span>
                  </button>
                )
              })}
            </div>
          </section>

          {!hasResults ? (
            <div className="dishes-empty">
              <p className="dishes-empty__title">Подходящих блюд нет</p>
              <p className="dishes-empty__text">
                {filter === 'stop' && counts.stop === 0
                  ? 'Сейчас все блюда меню обеспечены годными ингредиентами.'
                  : filter === 'available' && counts.available === 0
                    ? 'Доступных блюд пока нет — оформите поставку на складе.'
                    : 'Попробуйте изменить поисковый запрос или\u00A0сбросить фильтр.'}
              </p>
              {filter === 'available' && counts.available === 0 ? (
                <a className="dishes-empty__btn" href="#/deliveries">
                  Оформить поставку
                </a>
              ) : (
                (query || filter !== 'all') && (
                  <button
                    type="button"
                    className="dishes-empty__btn"
                    onClick={() => {
                      setQuery('')
                      setFilter('all')
                    }}
                  >
                    Показать все блюда
                  </button>
                )
              )}
            </div>
          ) : (
            <>
              {showStopSection && (
                <section className="stop-list" aria-label="Стоп-лист блюд">
                  <div className="stop-list__head">
                    <div>
                      <span className="stop-list__eyebrow">Стоп-лист</span>
                      <h2 className="stop-list__title">
                        Недоступно к{'\u00A0'}заказу: {visibleStopDishes.length}
                      </h2>
                    </div>
                    <a className="stop-list__action" href="#/deliveries">
                      Оформить поставку
                    </a>
                  </div>

                  <div className="stop-list__items">
                    {visibleStopDishes.map((dish) => (
                      <article key={dish.id} className="stop-card">
                        <div className="stop-card__top">
                          <img
                            className="stop-card__thumb"
                            src={dish.image}
                            alt={dish.name}
                            loading="lazy"
                            decoding="async"
                          />
                          <div className="stop-card__info">
                            <div className="stop-card__meta">
                              <h3 className="stop-card__name">{dish.name}</h3>
                              <span className="stop-card__price">
                                {dish.weight} / {dish.price}{'\u00A0'}₽
                              </span>
                            </div>
                            <p className="stop-card__reason">{getStopReason(dish)}</p>
                          </div>
                        </div>

                        {dish.missingIngredients.length > 0 && (
                          <ul className="stop-card__missing">
                            {dish.missingIngredients.map((ing) => (
                              <li key={ing.productId} className="stop-card__missing-row">
                                <span className="stop-card__ing-name">{ing.productName}</span>
                                <span className="stop-card__ing-nums">
                                  нужно {ing.required}{'\u00A0'}{ing.unit}, годно {ing.available}{'\u00A0'}{ing.unit}
                                </span>
                                <span className="stop-card__shortage">
                                  не{'\u00A0'}хватает {ing.shortage}{'\u00A0'}{ing.unit}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {showMenuSection && (
                <section className="dishes-menu" aria-label="Доступные блюда">
                  <div className="dishes-menu__head">
                    <h2 className="dishes-menu__title">Доступно в{'\u00A0'}меню</h2>
                    <span className="dishes-menu__count">
                      Позиций: {visibleAvailableDishes.length}
                    </span>
                  </div>

                  <div className="dishes-grid">
                    {visibleAvailableDishes.map((dish) => (
                      <article key={dish.id} className="dish-card">
                        <div className="dish-card__top">
                          <img
                            className="dish-card__thumb"
                            src={dish.image}
                            alt={dish.name}
                            loading="lazy"
                            decoding="async"
                          />
                          <div className="dish-card__head">
                            <div className="dish-card__badges">
                              <span className="dish-card__status">Доступно к{'\u00A0'}заказу</span>
                              {dish.maxPortions !== null && dish.maxPortions > 0 && (
                                <span
                                  className={`dish-card__portions${dish.maxPortions === 1 ? ' is-low' : ''}`}
                                >
                                  Хватит на {formatPortions(dish.maxPortions)}
                                </span>
                              )}
                            </div>
                            <h3 className="dish-card__name">{dish.name}</h3>
                            <p className="dish-card__meta">
                              {dish.weight} / {dish.price}{'\u00A0'}₽
                            </p>
                          </div>
                        </div>

                        {dish.ingredients.length > 0 && (
                          <ul
                            className="dish-card__ingredients"
                            aria-label={`Состав блюда ${dish.name}`}
                          >
                            <li className="dish-card__ing-title">
                              Состав и{'\u00A0'}остаток на{'\u00A0'}складе
                            </li>
                            {dish.ingredients.map((ing) => (
                              <li
                                key={ing.productId}
                                className={`dish-card__ing${ing.isExpiringSoon ? ' is-urgent' : ''}`}
                              >
                                <span>{ing.productName}</span>
                                <span className="dish-card__ing-qty">
                                  на порцию {ing.required}{'\u00A0'}{ing.unit}, есть{' '}
                                  {ing.available}{'\u00A0'}{ing.unit}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
