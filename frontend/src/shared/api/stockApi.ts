import { apiRequest } from './client'

export interface ApiProduct {
  id: number
  name: string
  unit: string
}

export interface ApiBatch {
  batchId: number
  productId: number
  productName: string
  supplyNumber: string
  supplyDate: string
  quantity: number
  expiresAt: string
  daysLeft: number
  expired: boolean
}

export interface ApiWriteOffResponse {
  batchId: number
  productId: number
  writtenOffQuantity: number
}

export interface ApiSupplyHistoryItem {
  productId: number
  productName: string
  quantity: number
  shelfLifeDays: number
  expiresAt: string
}

export interface ApiSupplyHistory {
  supplyId: number
  number: string
  supplyDate: string
  items: ApiSupplyHistoryItem[]
}

export interface ApiSupplyItemInput {
  productId: number
  quantity: number
  shelfLifeDays: number
}

export interface ApiSupplyRequest {
  number: string
  supplyDate: string
  items: ApiSupplyItemInput[]
}

export interface ApiSupplyBatch {
  batchId: number
  productId: number
  quantity: number
  expiresAt: string
}

export interface ApiSupplyResponse {
  supplyId: number
  batches: ApiSupplyBatch[]
}

export interface ApiMissingIngredient {
  productId: number
  name: string
  required: number
  available: number
}

export interface ApiDish {
  dishId: number
  name: string
  available: boolean
  maxPortions?: number
  missingIngredients: ApiMissingIngredient[]
}

export interface ApiOrderItemRequest {
  dishId: number
  quantity: number
}

export interface ApiOrderRequest {
  items: ApiOrderItemRequest[]
}

export interface ApiOrderItemResponse {
  dishId: number
  name: string
  quantity: number
}

export interface ApiOrderResponse {
  orderId: number
  items: ApiOrderItemResponse[]
}

export interface ApiOrderHistory {
  orderId: number
  createdAt: string
  items: ApiOrderItemResponse[]
}

export function fetchProducts(): Promise<ApiProduct[]> {
  return apiRequest<ApiProduct[]>('/api/products')
}

export function fetchBatches(expiringWithinDays?: number): Promise<ApiBatch[]> {
  const qs =
    typeof expiringWithinDays === 'number'
      ? `?expiringWithinDays=${expiringWithinDays}`
      : ''
  return apiRequest<ApiBatch[]>(`/api/batches${qs}`)
}

export function writeOffBatch(batchId: number | string): Promise<ApiWriteOffResponse> {
  return apiRequest<ApiWriteOffResponse>(`/api/batches/${batchId}/write-off`, {
    method: 'POST',
  })
}

export function fetchSupplies(): Promise<ApiSupplyHistory[]> {
  return apiRequest<ApiSupplyHistory[]>('/api/supplies')
}

export function createSupply(payload: ApiSupplyRequest): Promise<ApiSupplyResponse> {
  return apiRequest<ApiSupplyResponse>('/api/supplies', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchDishes(): Promise<ApiDish[]> {
  return apiRequest<ApiDish[]>('/api/dishes')
}

export function fetchStopList(): Promise<ApiDish[]> {
  return apiRequest<ApiDish[]>('/api/stop-list')
}

export function fetchOrders(): Promise<ApiOrderHistory[]> {
  return apiRequest<ApiOrderHistory[]>('/api/orders')
}

export function createOrder(payload: ApiOrderRequest): Promise<ApiOrderResponse> {
  return apiRequest<ApiOrderResponse>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
