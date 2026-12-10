import type { ApiDish } from '@/shared/api'
import { getDishMeta } from './dishMeta'
import type { DishIngredientStock, DishItem, DishStockInfo } from './types'

export function mapApiDishes(
  apiDishes: ApiDish[],
  unitByProduct: Map<string, string>,
  stockByProduct?: Map<string, DishStockInfo>,
): DishItem[] {
  return apiDishes.map((dish) => {
    const meta = getDishMeta(dish.dishId)
    const ingredients: DishIngredientStock[] = stockByProduct
      ? meta.recipe.map((item) => {
          const stock = stockByProduct.get(item.productId)
          const available = stock?.validQuantity ?? 0
          const daysLeft = stock?.nearestValidDaysLeft
          return {
            productId: item.productId,
            productName: stock?.name ?? `Продукт #${item.productId}`,
            unit: stock?.unit ?? unitByProduct.get(item.productId) ?? 'г',
            required: item.required,
            available,
            portions: item.required > 0 ? Math.floor(available / item.required) : 0,
            isExpiringSoon: daysLeft !== null && daysLeft !== undefined && daysLeft >= 0 && daysLeft <= 2,
          }
        })
      : []

    const maxPortions =
      typeof dish.maxPortions === 'number'
        ? dish.maxPortions
        : stockByProduct && ingredients.length > 0
          ? Math.min(...ingredients.map((i) => i.portions))
          : null

    return {
      id: String(dish.dishId),
      name: dish.name,
      price: meta.price,
      weight: meta.weight,
      image: meta.image,
      available: dish.available,
      ingredients,
      maxPortions,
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
