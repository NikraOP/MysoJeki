import { CATEGORY_LABELS, type ProductCategory } from '@/entities/product'
import type {
  CategoryFilter,
  InventoryFilterState,
  StatusCounts,
  StatusFilter,
  ViewMode,
} from './types'
import './InventoryFilters.scss'

interface InventoryFiltersProps {
  value: InventoryFilterState
  counts: StatusCounts
  onChange: (next: InventoryFilterState) => void
}

const STATUS_OPTIONS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'Все' },
  { key: 'expired', label: 'Просрочено' },
  { key: 'expiring', label: 'Скоро истекает' },
  { key: 'ok', label: 'В норме' },
]

const VIEW_OPTIONS: { key: ViewMode; label: string }[] = [
  { key: 'products', label: 'По продуктам' },
  { key: 'batches', label: 'Все партии' },
]

const CATEGORY_KEYS = Object.keys(CATEGORY_LABELS) as ProductCategory[]

export function InventoryFilters({ value, counts, onChange }: InventoryFiltersProps) {
  const update = (patch: Partial<InventoryFilterState>) => {
    onChange({ ...value, ...patch })
  }

  return (
    <section className="inventory-filters" aria-label="Поиск и фильтры остатков">
      <div className="inventory-filters__top">
        <div className="inventory-filters__search">
          <svg
            className="inventory-filters__search-icon"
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
            className="inventory-filters__input"
            value={value.query}
            onChange={(e) => update({ query: e.target.value })}
            placeholder="Поиск по продукту или номеру поставки"
            aria-label="Поиск по продукту или номеру поставки"
          />
          {value.query && (
            <button
              type="button"
              className="inventory-filters__clear"
              onClick={() => update({ query: '' })}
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

        <select
          className="inventory-filters__select"
          value={value.category}
          onChange={(e) => update({ category: e.target.value as CategoryFilter })}
          aria-label="Категория продуктов"
        >
          <option value="all">Все категории</option>
          {CATEGORY_KEYS.map((key) => (
            <option key={key} value={key}>
              {CATEGORY_LABELS[key]}
            </option>
          ))}
        </select>

        <div className="inventory-filters__view" role="group" aria-label="Режим отображения">
          {VIEW_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              className={`inventory-filters__view-btn${value.view === opt.key ? ' is-active' : ''}`}
              onClick={() => update({ view: opt.key })}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="inventory-filters__statuses" role="group" aria-label="Фильтр по сроку годности">
        {STATUS_OPTIONS.map((opt) => {
          const isActive = value.status === opt.key
          const count = counts[opt.key]
          return (
            <button
              key={opt.key}
              type="button"
              className={`inventory-filters__chip inventory-filters__chip--${opt.key}${isActive ? ' is-active' : ''}`}
              onClick={() => update({ status: opt.key })}
            >
              <span>{opt.label}</span>
              <span className="inventory-filters__chip-count">{count}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
