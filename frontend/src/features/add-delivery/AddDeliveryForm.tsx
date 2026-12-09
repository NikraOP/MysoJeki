import { useState, type FormEvent } from 'react'
import type { CreateDeliveryInput, Product } from '@/entities/product'
import type { DeliveryDraftRow } from './types'
import './AddDeliveryForm.scss'

interface AddDeliveryFormProps {
  products: Product[]
  suggestedNumber: string
  isSubmitting: boolean
  onSubmit: (input: CreateDeliveryInput) => Promise<void>
}

const MS_PER_DAY = 86_400_000

function formatIsoOffset(daysOffset: number): string {
  const date = new Date()
  date.setDate(date.getDate() + daysOffset)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function calcShelfLifeDays(receivedAt: string, expiresAt: string): number {
  const [ry, rm, rd] = receivedAt.split('-').map(Number)
  const [ey, em, ed] = expiresAt.split('-').map(Number)
  const start = new Date(ry, rm - 1, rd).getTime()
  const end = new Date(ey, em - 1, ed).getTime()
  return Math.round((end - start) / MS_PER_DAY)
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
    const qty = Number(quantity)
    const num = i + 1

    if (!productId) return { ok: false, error: `Выберите продукт в строке ${num}.` }
    if (!Number.isInteger(qty) || qty < 1) {
      return { ok: false, error: `Укажите целое количество больше 0 в строке ${num}.` }
    }
    if (!expiresAt) return { ok: false, error: `Укажите срок годности в строке ${num}.` }

    const shelfLifeDays = calcShelfLifeDays(receivedAt, expiresAt)
    if (shelfLifeDays < 1) {
      return {
        ok: false,
        error: `Срок годности в строке ${num} должен быть хотя бы на 1 день позже даты приёмки.`,
      }
    }

    items.push({ productId, quantity: qty, expiresAt, shelfLifeDays })
  }

  return { ok: true, data: { deliveryNumber: cleanNumber, receivedAt, items } }
}

export function AddDeliveryForm({
  products,
  suggestedNumber,
  isSubmitting,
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return

    const resolvedRows = rows.map((row) => ({
      ...row,
      productId: row.productId || defaultProductId,
    }))
    const result = validateDelivery(deliveryNumber, receivedAt, resolvedRows)
    if (!result.ok) {
      setError(result.error)
      return
    }

    try {
      await onSubmit(result.data)
      setError(null)
      setCustomNumber(null)
      setRows([createDraftRow(defaultProductId)])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить поставку')
    }
  }

  return (
    <form className="add-delivery-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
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
            placeholder="Например, П-001"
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
          const activeProductId = row.productId || defaultProductId
          const unit = unitByProduct.get(activeProductId) ?? 'г'
          const shelfDays =
            receivedAt && row.expiresAt
              ? calcShelfLifeDays(receivedAt, row.expiresAt)
              : null

          return (
            <div key={row.rowId} className="add-delivery-form__row">
              <label className="add-delivery-form__field">
                <span className="add-delivery-form__row-label">
                  Продукт #{idx + 1}
                </span>
                <select
                  className="add-delivery-form__control"
                  value={activeProductId}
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
                    min="1"
                    step="1"
                    inputMode="numeric"
                    className="add-delivery-form__control add-delivery-form__control--qty"
                    value={row.quantity}
                    onChange={(e) => updateRow(row.rowId, { quantity: e.target.value })}
                    placeholder="1000"
                    aria-label={`Количество в строке ${idx + 1}`}
                  />
                  <span className="add-delivery-form__unit">{unit}</span>
                </div>
              </label>

              <label className="add-delivery-form__field">
                <span className="add-delivery-form__row-label">
                  Годен до {shelfDays !== null && shelfDays > 0 ? `(${shelfDays} дн.)` : ''}
                </span>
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
                disabled={rows.length <= 1 || isSubmitting}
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
          disabled={isSubmitting}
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
          disabled={isSubmitting || products.length === 0}
        >
          {isSubmitting ? 'Сохраняем...' : 'Оформить поставку'}
        </button>
      </div>
    </form>
  )
}
