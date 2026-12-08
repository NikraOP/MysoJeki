import { useMemo, useState } from 'react'
import { evaluateDishes, MOCK_DISHES, type DishAvailability } from '@/entities/dish'
import { buildProductSummaries, useWarehouse } from '@/entities/product'
import { PageHeader } from '@/shared/ui'
import './DishesPage.scss'

type DishFilter = 'all' | 'available' | 'stop' | 'hot'

const FILTER_OPTIONS: { key: DishFilter; label: string }[] = [
  { key: 'all', label: 'Все' },
  { key: 'available', label: 'Доступны' },
  { key: 'stop', label: 'Стоп-лист' },
  { key: 'hot', label: 'Приоритет продажи' },
]

function formatUrgentDays(daysLeft: number): string {
  if (daysLeft <= 0) return 'истекает сегодня'
  return `осталось ${daysLeft}\u00A0дн.`
}

function matchesSearch(dish: DishAvailability, query: string): boolean {
  if (!query) return true
  if (dish.name.toLowerCase().includes(query)) return true
  return dish.ingredientsResolved.some((ing) =>
    ing.productName.toLowerCase().includes(query),
  )
}

export function DishesPage() {
  const { products, batches } = useWarehouse()
  const [filter, setFilter] = useState<DishFilter>('all')
  const [query, setQuery] = useState('')

  const evaluated = useMemo(() => {
    const summaries = buildProductSummaries(products, batches)
    return evaluateDishes(MOCK_DISHES, summaries)
  }, [products, batches])

  const counts = useMemo(
    () => ({
      all: evaluated.length,
      available: evaluated.filter((d) => d.available).length,
      stop: evaluated.filter((d) => !d.available).length,
      hot: evaluated.filter((d) => d.isHotOffer).length,
    }),
    [evaluated],
  )

  const queryNorm = query.trim().toLowerCase()

  const stopDishes = useMemo(
    () =>
      evaluated.filter(
        (d) => !d.available && matchesSearch(d, queryNorm),
      ),
    [evaluated, queryNorm],
  )

  const availableDishes = useMemo(() => {
    return evaluated
      .filter((d) => {
        if (!d.available) return false
        if (filter === 'hot' && !d.isHotOffer) return false
        return matchesSearch(d, queryNorm)
      })
      .sort((a, b) => Number(b.isHotOffer) - Number(a.isHotOffer))
  }, [evaluated, filter, queryNorm])

  const showStopSection =
    (filter === 'all' || filter === 'stop') && stopDishes.length > 0
  const showMenuSection =
    filter !== 'stop' && availableDishes.length > 0
  const hasResults = showStopSection || showMenuSection

  return (
    <div className="dishes-page">
      <PageHeader
        title="Блюда и стоп-лист"
        subtitle={'Доступность меню ресторана, причины стоп-листа и\u00A0недостающие ингредиенты'}
        actions={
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
            <button
              type="button"
              className="dishes-page__stat dishes-page__stat--warn"
              onClick={() => setFilter('hot')}
            >
              <span className="dishes-page__stat-value">{counts.hot}</span>
              <span className="dishes-page__stat-label">приоритет</span>
            </button>
          </div>
        }
      />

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
            placeholder="Поиск по блюду или ингредиенту"
            aria-label="Поиск по блюду или ингредиенту"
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
              : 'Попробуйте изменить поисковый запрос или\u00A0сбросить фильтр.'}
          </p>
          {(query || filter !== 'all') && (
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
                    Недоступно к{'\u00A0'}заказу: {stopDishes.length}
                  </h2>
                </div>
                <a className="stop-list__action" href="#/deliveries">
                  Оформить поставку
                </a>
              </div>

              <div className="stop-list__items">
                {stopDishes.map((dish) => (
                  <article key={dish.id} className="stop-card">
                    <div className="stop-card__top">
                      <img
                        className="stop-card__thumb"
                        src={dish.image}
                        alt={dish.name}
                        loading="lazy"
                      />
                      <div className="stop-card__info">
                        <div className="stop-card__meta">
                          <h3 className="stop-card__name">{dish.name}</h3>
                          <span className="stop-card__price">
                            {dish.weight} / {dish.price}{'\u00A0'}₽
                          </span>
                        </div>
                        <p className="stop-card__reason">{dish.reason}</p>
                      </div>
                    </div>

                    <ul className="stop-card__missing">
                      {dish.missingIngredients.map((ing) => (
                        <li key={ing.productId} className="stop-card__missing-row">
                          <span className="stop-card__ing-name">{ing.productName}</span>
                          <span className="stop-card__ing-nums">
                            нужно {ing.required}{'\u00A0'}{ing.unit}, годно {ing.available}{'\u00A0'}{ing.unit}
                            {ing.expired > 0 ? ` (просрочено ${ing.expired}\u00A0${ing.unit})` : ''}
                          </span>
                          <span className="stop-card__shortage">
                            не{'\u00A0'}хватает {ing.shortage}{'\u00A0'}{ing.unit}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </section>
          )}

          {showMenuSection && (
            <section className="dishes-menu" aria-label="Доступные блюда">
              <div className="dishes-menu__head">
                <h2 className="dishes-menu__title">
                  {filter === 'hot' ? 'Рекомендуем продавать в\u00A0первую очередь' : 'Доступно в\u00A0меню'}
                </h2>
                <span className="dishes-menu__count">Позиций: {availableDishes.length}</span>
              </div>

              <div className="dishes-grid">
                {availableDishes.map((dish) => (
                  <article key={dish.id} className="dish-card">
                    <div className="dish-card__top">
                      <img
                        className="dish-card__thumb"
                        src={dish.image}
                        alt={dish.name}
                        loading="lazy"
                      />
                      <div className="dish-card__head">
                        <div className="dish-card__badges">
                          <span className="dish-card__status">
                            Доступно / до{'\u00A0'}{dish.maxPortions}{'\u00A0'}порц.
                          </span>
                          {dish.isHotOffer && (
                            <span className="dish-card__hot">Приоритет</span>
                          )}
                        </div>
                        <h3 className="dish-card__name">{dish.name}</h3>
                        <p className="dish-card__meta">
                          {dish.weight} / {dish.price}{'\u00A0'}₽
                        </p>
                      </div>
                    </div>

                    {dish.isHotOffer && (
                      <p className="dish-card__hot-note">
                        Скоро истекает:{' '}
                        {dish.urgentIngredients
                          .map((u) => `${u.productName} (${formatUrgentDays(u.daysLeft)})`)
                          .join(', ')}
                      </p>
                    )}

                    <ul className="dish-card__ingredients">
                      {dish.ingredientsResolved.map((ing) => (
                        <li
                          key={ing.productId}
                          className={`dish-card__ing${ing.isUrgent ? ' is-urgent' : ''}`}
                        >
                          <span>{ing.productName}</span>
                          <span className="dish-card__ing-qty">
                            {ing.required}{'\u00A0'}{ing.unit}
                          </span>
                        </li>
                      ))}
                    </ul>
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
