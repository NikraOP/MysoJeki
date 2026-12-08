import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { MOCK_BATCHES, MOCK_PRODUCTS } from './mockData'
import type { CreateDeliveryInput, DeliveryRecord, Product, ProductBatch } from './types'
import { WarehouseContext } from './warehouseContext'

function buildInitialDeliveries(batches: ProductBatch[]): DeliveryRecord[] {
  const byNumber: Record<string, DeliveryRecord> = {}

  for (const batch of batches) {
    const existing = byNumber[batch.deliveryNumber]
    if (existing) {
      existing.batches.push(batch)
    } else {
      byNumber[batch.deliveryNumber] = {
        id: `del-${batch.deliveryNumber}`,
        deliveryNumber: batch.deliveryNumber,
        receivedAt: batch.receivedAt,
        batches: [batch],
      }
    }
  }

  return Object.values(byNumber).sort(
    (a, b) =>
      b.receivedAt.localeCompare(a.receivedAt) ||
      b.deliveryNumber.localeCompare(a.deliveryNumber),
  )
}

export function WarehouseProvider({ children }: { children: ReactNode }) {
  const [products] = useState<Product[]>(MOCK_PRODUCTS)
  const [batches, setBatches] = useState<ProductBatch[]>(MOCK_BATCHES)
  const [deliveries, setDeliveries] = useState<DeliveryRecord[]>(() =>
    buildInitialDeliveries(MOCK_BATCHES),
  )

  const addDelivery = useCallback((input: CreateDeliveryInput): DeliveryRecord => {
    const stamp = Date.now()
    const deliveryNumber = input.deliveryNumber.trim()

    const createdBatches: ProductBatch[] = input.items.map((item, idx) => ({
      id: `b-${stamp}-${idx}`,
      productId: item.productId,
      deliveryNumber,
      receivedAt: input.receivedAt,
      expiresAt: item.expiresAt,
      quantity: Math.round(item.quantity * 10) / 10,
    }))

    const record: DeliveryRecord = {
      id: `del-${stamp}`,
      deliveryNumber,
      receivedAt: input.receivedAt,
      batches: createdBatches,
    }

    setBatches((prev) => [...createdBatches, ...prev])
    setDeliveries((prev) => [record, ...prev])
    return record
  }, [])

  const value = useMemo(
    () => ({ products, batches, deliveries, addDelivery }),
    [products, batches, deliveries, addDelivery],
  )

  return <WarehouseContext.Provider value={value}>{children}</WarehouseContext.Provider>
}
