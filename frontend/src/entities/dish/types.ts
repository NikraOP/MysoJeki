export interface StockItem {
  id: string
  name: string
  unit: string
  validQuantity: number
  expiredQuantity: number
  nearestValidDaysLeft: number | null
}

export interface DishIngredient {
  productId: string
  quantity: number
}

export interface Dish {
  id: string
  name: string
  price: number
  weight: string
  image: string
  ingredients: DishIngredient[]
}

export interface ResolvedIngredient {
  productId: string
  productName: string
  unit: string
  required: number
  available: number
  expired: number
  shortage: number
  daysLeft: number | null
  isMissing: boolean
  isUrgent: boolean
}

export interface MissingIngredient {
  productId: string
  productName: string
  unit: string
  required: number
  available: number
  expired: number
  shortage: number
}

export interface UrgentIngredient {
  productId: string
  productName: string
  daysLeft: number
}

export interface DishAvailability extends Dish {
  available: boolean
  maxPortions: number
  ingredientsResolved: ResolvedIngredient[]
  missingIngredients: MissingIngredient[]
  reason: string | null
  urgentIngredients: UrgentIngredient[]
  isHotOffer: boolean
}
