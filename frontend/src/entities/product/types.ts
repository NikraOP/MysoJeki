export type ProductCategory = 'meat' | 'vegetables' | 'greens' | 'dairy'

export type ProductUnit = 'кг' | 'л'

export type ExpiryStatus = 'expired' | 'expiring' | 'ok'

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  meat: 'Мясо и птица',
  vegetables: 'Овощи',
  greens: 'Грибы и зелень',
  dairy: 'Молочка и соусы',
}

export interface Product {
  id: string
  name: string
  category: ProductCategory
  unit: ProductUnit
  image: string
}

export interface ProductBatch {
  id: string
  productId: string
  deliveryNumber: string
  receivedAt: string
  expiresAt: string
  quantity: number
}

export interface BatchWithMeta extends ProductBatch {
  daysLeft: number
  status: ExpiryStatus
  isFifoNext: boolean
}

export interface ProductSummary extends Product {
  batches: BatchWithMeta[]
  totalQuantity: number
  validQuantity: number
  expiredQuantity: number
  worstStatus: ExpiryStatus
  nearestExpiry: string | null
  nearestDaysLeft: number | null
  nearestValidDaysLeft: number | null
}

export interface DeliveryItemInput {
  productId: string
  quantity: number
  expiresAt: string
}

export interface CreateDeliveryInput {
  deliveryNumber: string
  receivedAt: string
  items: DeliveryItemInput[]
}

export interface DeliveryRecord {
  id: string
  deliveryNumber: string
  receivedAt: string
  batches: ProductBatch[]
}
