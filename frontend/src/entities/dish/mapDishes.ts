import type { ApiDish } from '@/shared/api'
import { getDishMeta } from './dishMeta'
import type { DishItem } from './types'

export function mapApiDishes(
  apiDishes: ApiDish[],
  unitByProduct: Map<string, string>,
): DishItem[] {
  return apiDishes.map((dish) => {
    const meta = getDishMeta(dish.dishId)
    return {
      id: String(dish.dishId),
      name: dish.name,
      price: meta.price,
      weight: meta.weight,
      image: meta.image,
      available: dish.available,
      missingIngredients: dish.missingIngredients.map((ing) => {
        const productId = String(ing.productId)
        return {
          productId,
          productName: ing.name,
          unit: unitByProduct.get(productId) ?? 'г',
          required: ing.required,
          available: ing.available,
          shortage: Math.max(0, ing.required - ing.available),
        }
      }),
    }
  })
}
