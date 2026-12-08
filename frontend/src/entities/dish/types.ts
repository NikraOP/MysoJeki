export interface DishVisualMeta {
  price: number
  weight: string
  image: string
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
  missingIngredients: DishMissingIngredient[]
}
