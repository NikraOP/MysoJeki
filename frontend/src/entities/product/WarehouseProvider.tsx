import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  ApiError,
  createOrder,
  createSupply,
  fetchBatches,
  fetchDishes,
  fetchOrders,
  fetchProducts,
  fetchSupplies,
  writeOffBatch as writeOffBatchApi,
  type ApiDish,
  type ApiMissingIngredient,
  type ApiOrderHistory,
  type ApiWriteOffResponse,
} from '@/shared/api'
import { getProductMeta } from './productMeta'
import type {
  CreateDeliveryInput,
  DeliveryRecord,
  OrderSubmitItem,
  OrderSubmitResult,
  Product,
  ProductBatch,
  SessionOrderRecord,
  WriteOffShortage,
} from './types'
import { WarehouseContext } from './warehouseContext'

function formatApiError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.details && typeof err.details === 'object' && !Array.isArray(err.details)) {
      const parts = Object.values(err.details as Record<string, unknown>)
        .map((val) => (Array.isArray(val) ? val.join(', ') : String(val)))
        .filter(Boolean)
      if (parts.length > 0) return `${err.message}: ${parts.join('; ')}`
    }
    return err.message
  }
  return err instanceof Error ? err.message : 'Неизвестная ошибка сервера'
}

function parseShortages(details: unknown, unitByProduct: Map<string, string>): WriteOffShortage[] {
  if (!Array.isArray(details)) return []
  return details.map((raw) => {
    const item = raw as ApiMissingIngredient
    const productId = String(item.productId)
    return {
      productId,
      productName: item.name,
      unit: unitByProduct.get(productId) ?? 'г',
      required: item.required,
      available: item.available,
      shortage: Math.max(0, item.required - item.available),
    }
  })
}

export function WarehouseProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([])
  const [batches, setBatches] = useState<ProductBatch[]>([])
  const [deliveries, setDeliveries] = useState<DeliveryRecord[]>([])
  const [serverOrders, setServerOrders] = useState<ApiOrderHistory[]>([])
  const [rejectedOrders, setRejectedOrders] = useState<SessionOrderRecord[]>([])
  const [dishes, setDishes] = useState<ApiDish[]>([])
  const [stopList, setStopList] = useState<ApiDish[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSnapshot = useCallback(async () => {
    const [apiProducts, apiBatches, apiDishes, apiSupplies, apiOrders] = await Promise.all([
      fetchProducts(),
      fetchBatches(),
      fetchDishes(),
      fetchSupplies(),
      fetchOrders(),
    ])

    return {
      products: apiProducts.map((p) => {
        const meta = getProductMeta(p.id, p.name)
        return {
          id: String(p.id),
          name: p.name,
          category: meta.category,
          unit: p.unit,
          image: meta.image,
        }
      }),
      batches: apiBatches.map((b) => ({
        id: String(b.batchId),
        productId: String(b.productId),
        deliveryNumber: b.supplyNumber || `Партия #${b.batchId}`,
        receivedAt: b.supplyDate || null,
        expiresAt: b.expiresAt,
        quantity: b.quantity,
        serverDaysLeft: b.daysLeft,
      })),
      deliveries: apiSupplies.map((supply) => ({
        id: String(supply.supplyId),
        deliveryNumber: supply.number,
        receivedAt: supply.supplyDate,
        batches: supply.items.map((item, idx) => ({
          id: `${supply.supplyId}-${idx}`,
          productId: String(item.productId),
          deliveryNumber: supply.number,
          receivedAt: supply.supplyDate,
          expiresAt: item.expiresAt,
          quantity: item.quantity,
        })),
      })),
      serverOrders: apiOrders,
      dishes: apiDishes,
      stopList: apiDishes.filter((d) => !d.available),
    }
  }, [])

  const applySnapshot = useCallback(
    (data: Awaited<ReturnType<typeof fetchSnapshot>>) => {
      setProducts(data.products)
      setBatches(data.batches)
      setDeliveries(data.deliveries)
      setServerOrders(data.serverOrders)
      setDishes(data.dishes)
      setStopList(data.stopList)
      setError(null)
    },
    [],
  )

  const refresh = useCallback(async () => {
    setError(null)
    try {
      const data = await fetchSnapshot()
      applySnapshot(data)
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setIsLoading(false)
    }
  }, [applySnapshot, fetchSnapshot])

  useEffect(() => {
    let active = true
    fetchSnapshot()
      .then((data) => {
        if (active) applySnapshot(data)
      })
      .catch((err: unknown) => {
        if (active) setError(formatApiError(err))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [applySnapshot, fetchSnapshot])

  const addDelivery = useCallback(
    async (input: CreateDeliveryInput): Promise<DeliveryRecord> => {
      const deliveryNumber = input.deliveryNumber.trim()
      try {
        const res = await createSupply({
          number: deliveryNumber,
          supplyDate: input.receivedAt,
          items: input.items.map((item) => ({
            productId: Number(item.productId),
            quantity: Math.round(item.quantity),
            shelfLifeDays: item.shelfLifeDays,
          })),
        })

        const createdBatches: ProductBatch[] = res.batches.map((b) => ({
          id: String(b.batchId),
          productId: String(b.productId),
          deliveryNumber,
          receivedAt: input.receivedAt,
          expiresAt: b.expiresAt,
          quantity: b.quantity,
        }))

        const record: DeliveryRecord = {
          id: String(res.supplyId),
          deliveryNumber,
          receivedAt: input.receivedAt,
          batches: createdBatches,
        }

        await refresh()
        return record
      } catch (err) {
        throw new Error(formatApiError(err))
      }
    },
    [refresh],
  )

  const writeOffBatch = useCallback(
    async (batchId: string): Promise<ApiWriteOffResponse> => {
      try {
        const res = await writeOffBatchApi(batchId)
        await refresh()
        return res
      } catch (err) {
        throw new Error(formatApiError(err))
      }
    },
    [refresh],
  )

  const placeOrder = useCallback(
    async (items: OrderSubmitItem[]): Promise<OrderSubmitResult> => {
      const unitByProduct = new Map(products.map((p) => [p.id, p.unit]))
      try {
        const res = await createOrder({
          items: items.map((i) => ({
            dishId: Number(i.dishId),
            quantity: i.quantity,
          })),
        })
        await refresh()
        return { ok: true, orderId: res.orderId, items: res.items }
      } catch (err) {
        if (err instanceof ApiError && err.code === 'INSUFFICIENT_INGREDIENTS') {
          return {
            ok: false,
            reason: err.message,
            shortages: parseShortages(err.details, unitByProduct),
          }
        }
        return {
          ok: false,
          reason: formatApiError(err),
          shortages: [],
        }
      }
    },
    [products, refresh],
  )

  const addRejectedOrder = useCallback((record: SessionOrderRecord) => {
    setRejectedOrders((prev) => [record, ...prev])
  }, [])

  const value = useMemo(
    () => ({
      products,
      batches,
      deliveries,
      serverOrders,
      rejectedOrders,
      dishes,
      stopList,
      isLoading,
      error,
      refresh,
      addDelivery,
      writeOffBatch,
      placeOrder,
      addRejectedOrder,
    }),
    [
      products,
      batches,
      deliveries,
      serverOrders,
      rejectedOrders,
      dishes,
      stopList,
      isLoading,
      error,
      refresh,
      addDelivery,
      writeOffBatch,
      placeOrder,
      addRejectedOrder,
    ],
  )

  return <WarehouseContext.Provider value={value}>{children}</WarehouseContext.Provider>
}
