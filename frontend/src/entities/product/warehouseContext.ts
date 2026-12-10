import { createContext, useContext } from 'react'
import type { ApiDish, ApiOrderHistory, ApiWriteOffResponse } from '@/shared/api'
import type {
  CreateDeliveryInput,
  DeliveryRecord,
  OrderSubmitItem,
  OrderSubmitResult,
  Product,
  ProductBatch,
  SessionOrderRecord,
} from './types'

export interface WarehouseContextValue {
  products: Product[]
  batches: ProductBatch[]
  deliveries: DeliveryRecord[]
  serverOrders: ApiOrderHistory[]
  rejectedOrders: SessionOrderRecord[]
  dishes: ApiDish[]
  stopList: ApiDish[]
  isLoading: boolean
  error: string | null
  refresh: () => Promise<void>
  addDelivery: (input: CreateDeliveryInput) => Promise<DeliveryRecord>
  writeOffBatch: (batchId: string) => Promise<ApiWriteOffResponse>
  placeOrder: (items: OrderSubmitItem[]) => Promise<OrderSubmitResult>
  addRejectedOrder: (record: SessionOrderRecord) => void
}

export const WarehouseContext = createContext<WarehouseContextValue | null>(null)

export function getNextDeliveryNumber(deliveries: DeliveryRecord[]): string {
  let maxNum = 0
  for (const item of deliveries) {
    const match = item.deliveryNumber.match(/(\d+)$/)
    if (match) {
      const num = Number(match[1])
      if (num > maxNum) maxNum = num
    }
  }
  return `П-${String(maxNum + 1).padStart(3, '0')}`
}

export function useWarehouse(): WarehouseContextValue {
  const ctx = useContext(WarehouseContext)
  if (!ctx) {
    throw new Error('useWarehouse должен использоваться внутри WarehouseProvider')
  }
  return ctx
}
