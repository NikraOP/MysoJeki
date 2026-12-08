import { useState, type FormEvent } from 'react'
import type { CreateDeliveryInput, Product } from '@/entities/product'
import type { DeliveryDraftRow } from './types'
import './AddDeliveryForm.scss'

interface AddDeliveryFormProps {
  products: Product[]
  suggestedNumber: string
  onSubmit: (input: CreateDeliveryInput) => void
}

function formatIsoOffset(daysOffset: number): string {
  const date = new Date()
  date.setDate(date.getDate() + daysOffset)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

let rowSeq = 1

function createDraftRow(productId: string): DeliveryDraftRow {
  rowSeq += 1
  return {
    rowId: `row-${rowSeq}`,
    productId,
    quantity: '',
    expiresAt: formatIsoOffset(5),
  }
}

type ValidationResult =
  | { ok: true; data: CreateDeliveryInput }
  | { ok: false; error: string }

function validateDelivery(
  deliveryNumber: string,
  receivedAt: string,
  rows: DeliveryDraftRow[],
): ValidationResult {
  const cleanNumber = deliveryNumber.trim()
  if (!cleanNumber) return { ok: false, error: 'Укажите номер поставки.' }
  if (!receivedAt) return { ok: false, error: 'Укажите дату приёмки.' }

  const items = []
  for (let i = 0; i < rows.length; i += 1) {
    const { productId, quantity, expiresAt } = rows[i]
    const qty = Number(quantity.replace(',', '.'))
    const num = i + 1

    if (!productId) return { ok: false, error: `Выберите продукт в строке ${num}.` }
    if (!Number.isFinite(qty) || qty <= 0) {
      return { ok: false, error: `Укажите количество больше 0 в строке ${num}.` }
    }
    if (!expiresAt) return { ok: false, error: `Укажите срок годности в строке ${num}.` }
    if (expiresAt < receivedAt) {
      return {
        ok: false,
        error: `Срок годности в строке ${num} не может быть раньше даты приёмки.`,
      }
    }

    items.push({ productId, quantity: qty, expiresAt })
  }

  return { ok: true, data: { deliveryNumber: cleanNumber, receivedAt, items } }
}

export function AddDeliveryForm({
  products,
  suggestedNumber,
  onSubmit,
}: AddDeliveryFormProps) {
  const defaultProductId = products[0]?.id ?? ''
  const [customNumber, setCustomNumber] = useState<string | null>(null)
  const [receivedAt, setReceivedAt] = useState(() => formatIsoOffset(0))
  const [rows, setRows] = useState<DeliveryDraftRow[]>(() => [
    createDraftRow(defaultProductId),
  ])
  const [error, setError] = useState<string | null>(null)

  const deliveryNumber = customNumber ?? suggestedNumber

  const unitByProduct = new Map(products.map((p) => [p.id, p.unit]))

  const updateRow = (rowId: string, patch: Partial<DeliveryDraftRow>) => {
    setError(null)
    setRows((prev) =>
      prev.map((row) => (row.rowId === rowId ? { ...row, ...patch } : row)),
    )
  }

  const addRow = () => {
    setError(null)
    const usedIds = new Set(rows.map((r) => r.productId))
    const nextProduct = products.find((p) => !usedIds.has(p.id)) ?? products[0]
    setRows((prev) => [...prev, createDraftRow(nextProduct?.id ?? '')])
  }

  const removeRow = (rowId: string) => {
    if (rows.length <= 1) return
    setError(null)
    setRows((prev) => prev.filter((row) => row.rowId !== rowId))
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const result = validateDelivery(deliveryNumber, receivedAt, rows)

    if (!result.ok) {
      setError(result.error)
      return
    }

    onSubmit(result.data)
    setError(null)
    setCustomNumber(null)
    setRows([createDraftRow(defaultProductId)])
  }

  return (
    <form className="add-delivery-form" onSubmit={handleSubmit} noValidate>
      <div className="add-delivery-form__head">
        <h2 className="add-delivery-form__title">Новая поставка</h2>
        <span className="add-delivery-form__hint">
          Каждая строка создаст отдельную партию на{'\u00A0'}складе
        </span>
      </div>

      <div className="add-delivery-form__meta">
        <label className="add-delivery-form__field">
          <span className="add-delivery-form__label">Номер поставки</span>
          <input
            type="text"
            className="add-delivery-form__control"
            value={deliveryNumber}
            onChange={(e) => {
              setError(null)
              setCustomNumber(e.target.value)
            }}
            placeholder="Например, П-2413"
          />
        </label>

        <label className="add-delivery-form__field">
          <span className="add-delivery-form__label">Дата приёмки</span>
          <input
            type="date"
            className="add-delivery-form__control"
            value={receivedAt}
            onChange={(e) => {
              setError(null)
              setReceivedAt(e.target.value)
            }}
          />
        </label>
      </div>

      <div className="add-delivery-form__rows">
        <div className="add-delivery-form__rows-head" aria-hidden="true">
          <span>Продукт</span>
          <span>Количество</span>
          <span>Годен до</span>
          <span />
        </div>

        {rows.map((row, idx) => {
          const unit = unitByProduct.get(row.productId) ?? 'кг'
          return (
            <div key={row.rowId} className="add-delivery-form__row">
              <label className="add-delivery-form__field">
                <span className="add-delivery-form__row-label">
                  Продукт #{idx + 1}
                </span>
                <select
                  className="add-delivery-form__control"
                  value={row.productId}
                  onChange={(e) => updateRow(row.rowId, { productId: e.target.value })}
                  aria-label={`Продукт в строке ${idx + 1}`}
                >
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} ({product.unit})
                    </option>
                  ))}
                </select>
              </label>

              <label className="add-delivery-form__field">
                <span className="add-delivery-form__row-label">Количество</span>
                <div className="add-delivery-form__qty-wrap">
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    inputMode="decimal"
                    className="add-delivery-form__control add-delivery-form__control--qty"
                    value={row.quantity}
                    onChange={(e) => updateRow(row.rowId, { quantity: e.target.value })}
                    placeholder="0.0"
                    aria-label={`Количество в строке ${idx + 1}`}
                  />
                  <span className="add-delivery-form__unit">{unit}</span>
                </div>
              </label>

              <label className="add-delivery-form__field">
                <span className="add-delivery-form__row-label">Годен до</span>
                <input
                  type="date"
                  className="add-delivery-form__control"
                  value={row.expiresAt}
                  onChange={(e) => updateRow(row.rowId, { expiresAt: e.target.value })}
                  aria-label={`Срок годности в строке ${idx + 1}`}
                />
              </label>

              <button
                type="button"
                className="add-delivery-form__remove"
                onClick={() => removeRow(row.rowId)}
                disabled={rows.length <= 1}
                aria-label={`Удалить строку ${idx + 1}`}
                title="Удалить строку"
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
            </div>
          )
        })}
      </div>

      {error && (
        <p className="add-delivery-form__error" role="alert">
          {error}
        </p>
      )}

      <div className="add-delivery-form__actions">
        <button
          type="button"
          className="add-delivery-form__btn add-delivery-form__btn--secondary"
          onClick={addRow}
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
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span>Добавить продукт</span>
        </button>

        <button
          type="submit"
          className="add-delivery-form__btn add-delivery-form__btn--primary"
        >
          Оформить поставку
        </button>
      </div>
    </form>
  )
}
