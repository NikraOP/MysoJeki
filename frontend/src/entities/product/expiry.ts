import type {
  BatchWithMeta,
  ExpiryStatus,
  Product,
  ProductBatch,
  ProductSummary,
  ProductUnit,
} from './types'

const MS_PER_DAY = 86_400_000

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

function parseLocalMidnight(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).getTime()
}

function getTodayMidnight(): number {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
}

export function getDaysLeft(expiresAt: string, today = getTodayMidnight()): number {
  return Math.round((parseLocalMidnight(expiresAt) - today) / MS_PER_DAY)
}

export function getExpiryStatus(daysLeft: number): ExpiryStatus {
  if (daysLeft < 0) return 'expired'
  if (daysLeft <= 2) return 'expiring'
  return 'ok'
}

export function formatDaysLeft(daysLeft: number): string {
  if (daysLeft < 0) {
    return `Просрочено ${Math.abs(daysLeft)}\u00A0дн.`
  }
  if (daysLeft === 0) {
    return 'Истекает сегодня'
  }
  return `Осталось ${daysLeft}\u00A0дн.`
}

export function formatDateRu(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}.${m}.${y}`
}

export function formatQty(quantity: number, unit: ProductUnit): string {
  return `${round2(quantity)}\u00A0${unit}`
}

export const STATUS_RANK: Record<ExpiryStatus, number> = {
  expired: 0,
  expiring: 1,
  ok: 2,
}

function prepareProductBatches(
  rawBatches: ProductBatch[],
  today: number,
): BatchWithMeta[] {
  const batches = rawBatches
    .map((batch) => {
      const daysLeft =
        typeof batch.serverDaysLeft === 'number'
          ? batch.serverDaysLeft
          : getDaysLeft(batch.expiresAt, today)
      return {
        ...batch,
        daysLeft,
        status: getExpiryStatus(daysLeft),
        isFifoNext: false,
      }
    })
    .sort((a, b) => a.daysLeft - b.daysLeft || Number(a.id) - Number(b.id))

  const fifoBatch = batches.find((batch) => batch.daysLeft >= 0)
  if (fifoBatch) {
    fifoBatch.isFifoNext = true
  }

  return batches
}

export function buildProductSummaries(
  products: Product[],
  batches: ProductBatch[],
): ProductSummary[] {
  const today = getTodayMidnight()
  const grouped: Record<string, ProductBatch[]> = {}

  for (const batch of batches) {
    ;(grouped[batch.productId] ??= []).push(batch)
  }

  return products.map((product) => {
    const productBatches = prepareProductBatches(grouped[product.id] ?? [], today)
    const nearest = productBatches[0] ?? null
    const fifo = productBatches.find((batch) => batch.isFifoNext) ?? null

    let validQuantity = 0
    let expiredQuantity = 0

    for (const batch of productBatches) {
      if (batch.daysLeft < 0) {
        expiredQuantity += batch.quantity
      } else {
        validQuantity += batch.quantity
      }
    }

    const valid = round2(validQuantity)
    const expired = round2(expiredQuantity)

    return {
      ...product,
      batches: productBatches,
      totalQuantity: round2(valid + expired),
      validQuantity: valid,
      expiredQuantity: expired,
      worstStatus: nearest?.status ?? 'ok',
      nearestExpiry: nearest?.expiresAt ?? null,
      nearestDaysLeft: nearest?.daysLeft ?? null,
      nearestValidDaysLeft: fifo?.daysLeft ?? null,
    }
  })
}
