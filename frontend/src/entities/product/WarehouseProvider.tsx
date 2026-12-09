import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  ApiError,
  createOrder,
  createSupply,
  fetchBatches,
  fetchDishes,
  fetchProducts,
  type ApiDish,
  type ApiMissingIngredient,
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

interface LocalBatchMeta {
  deliveryNumber: string
  receivedAt: string
}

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
  const [orders, setOrders] = useState<SessionOrderRecord[]>([])
  const [dishes, setDishes] = useState<ApiDish[]>([])
  const [stopList, setStopList] = useState<ApiDish[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const batchMetaRef = useRef<Record<string, LocalBatchMeta>>({})

  const fetchSnapshot = useCallback(async () => {
    const [apiProducts, apiBatches, apiDishes] = await Promise.all([
      fetchProducts(),
      fetchBatches(),
      fetchDishes(),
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
      batches: apiBatches.map((b) => {
        const id = String(b.batchId)
        const local = batchMetaRef.current[id]
        return {
          id,
          productId: String(b.productId),
          deliveryNumber: local?.deliveryNumber ?? `Партия #${id}`,
          receivedAt: local?.receivedAt ?? null,
          expiresAt: b.expiresAt,
          quantity: b.quantity,
          serverDaysLeft: b.daysLeft,
        }
      }),
      dishes: apiDishes,
      stopList: apiDishes.filter((d) => !d.available),
    }
  }, [])

  const applySnapshot = useCallback(
    (data: Awaited<ReturnType<typeof fetchSnapshot>>) => {
      setProducts(data.products)
      setBatches(data.batches)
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

        const createdBatches: ProductBatch[] = res.batches.map((b) => {
          const id = String(b.batchId)
          batchMetaRef.current[id] = {
            deliveryNumber,
            receivedAt: input.receivedAt,
          }
          return {
            id,
            productId: String(b.productId),
            deliveryNumber,
            receivedAt: input.receivedAt,
            expiresAt: b.expiresAt,
            quantity: b.quantity,
          }
        })

        const record: DeliveryRecord = {
          id: String(res.supplyId),
          deliveryNumber,
          receivedAt: input.receivedAt,
          batches: createdBatches,
        }

        setDeliveries((prev) => [record, ...prev])
        await refresh()
        return record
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

  const addOrderRecord = useCallback((record: SessionOrderRecord) => {
    setOrders((prev) => [record, ...prev])
  }, [])

  const value = useMemo(
    () => ({
      products,
      batches,
      deliveries,
      orders,
      dishes,
      stopList,
      isLoading,
      error,
      refresh,
      addDelivery,
      placeOrder,
      addOrderRecord,
    }),
    [
      products,
      batches,
      deliveries,
      orders,
      dishes,
      stopList,
      isLoading,
      error,
      refresh,
      addDelivery,
      placeOrder,
      addOrderRecord,
    ],
  )

  return <WarehouseContext.Provider value={value}>{children}</WarehouseContext.Provider>
}
