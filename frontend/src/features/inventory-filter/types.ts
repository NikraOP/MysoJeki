import type { ExpiryStatus, ProductCategory } from '@/entities/product'

export type StatusFilter = 'all' | ExpiryStatus

export type CategoryFilter = 'all' | ProductCategory

export type ViewMode = 'products' | 'batches'

export interface InventoryFilterState {
  query: string
  status: StatusFilter
  category: CategoryFilter
  view: ViewMode
}

export interface StatusCounts {
  all: number
  expired: number
  expiring: number
  ok: number
}
