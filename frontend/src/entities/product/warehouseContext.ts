import { createContext, useContext } from 'react'
import type { CreateDeliveryInput, DeliveryRecord, Product, ProductBatch } from './types'

export interface WarehouseContextValue {
  products: Product[]
  batches: ProductBatch[]
  deliveries: DeliveryRecord[]
  addDelivery: (input: CreateDeliveryInput) => DeliveryRecord
}

export const WarehouseContext = createContext<WarehouseContextValue | null>(null)

export function getNextDeliveryNumber(deliveries: DeliveryRecord[]): string {
  let maxNum = 2400
  for (const item of deliveries) {
    const match = item.deliveryNumber.match(/(\d+)$/)
    if (match) {
      const num = Number(match[1])
      if (num > maxNum) maxNum = num
    }
  }
  return `П-${maxNum + 1}`
}

export function useWarehouse(): WarehouseContextValue {
  const ctx = useContext(WarehouseContext)
  if (!ctx) {
    throw new Error('useWarehouse должен использоваться внутри WarehouseProvider')
  }
  return ctx
}
