export interface DishRecipeItem {
  productId: string
  required: number
}

export interface DishVisualMeta {
  price: number
  weight: string
  image: string
  recipe: DishRecipeItem[]
}

export interface DishStockInfo {
  name: string
  unit: string
  validQuantity: number
  nearestValidDaysLeft: number | null
}

export interface DishIngredientStock {
  productId: string
  productName: string
  unit: string
  required: number
  available: number
  portions: number
  isExpiringSoon: boolean
}

export interface DishMissingIngredient {
  productId: string
  productName: string
  unit: string
  required: number
  available: number
  shortage: number
}

export interface DishItem {
  id: string
  name: string
  price: number
  weight: string
  image: string
  available: boolean
  ingredients: DishIngredientStock[]
  maxPortions: number | null
  missingIngredients: DishMissingIngredient[]
}
