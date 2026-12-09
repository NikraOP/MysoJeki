export type ProductCategory = 'meat' | 'vegetables' | 'greens' | 'dairy'

export type ProductUnit = string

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
  receivedAt: string | null
  expiresAt: string
  quantity: number
  serverDaysLeft?: number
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
  shelfLifeDays: number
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

export interface WriteOffShortage {
  productId: string
  productName: string
  unit: ProductUnit
  required: number
  available: number
  shortage: number
}

export interface OrderSubmitItem {
  dishId: string
  quantity: number
}

export interface OrderAcceptedItem {
  dishId: number
  name: string
  quantity: number
}

export type OrderSubmitResult =
  | { ok: true; orderId: number; items: OrderAcceptedItem[] }
  | { ok: false; reason: string; shortages: WriteOffShortage[] }

export interface SessionOrderLine {
  dishId: string
  dishName: string
  quantity: number
  price: number
}

export interface SessionOrderRecord {
  id: string
  number: string
  createdAt: string
  status: 'accepted' | 'rejected'
  items: SessionOrderLine[]
  totalPrice: number
  reason: string | null
  shortages: WriteOffShortage[]
}
