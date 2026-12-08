import type {
  Dish,
  DishAvailability,
  MissingIngredient,
  ResolvedIngredient,
  StockItem,
  UrgentIngredient,
} from './types'

function roundQty(value: number): number {
  return Math.round(value * 100) / 100
}

function buildMissingReason(missing: MissingIngredient[]): string | null {
  if (missing.length === 0) return null
  const allZeroValid = missing.every((item) => item.available <= 0)
  const hasExpired = missing.some((item) => item.expired > 0)

  if (allZeroValid && hasExpired) {
    return 'На складе остались только просроченные партии'
  }
  if (allZeroValid) {
    return 'Нет годных ингредиентов на складе'
  }
  return 'Недостаточно годных ингредиентов на складе'
}

export function evaluateDishes(dishes: Dish[], stock: StockItem[]): DishAvailability[] {
  const stockById = new Map(stock.map((item) => [item.id, item]))

  return dishes.map((dish) => {
    const ingredientsResolved: ResolvedIngredient[] = []
    const missingIngredients: MissingIngredient[] = []
    const urgentIngredients: UrgentIngredient[] = []
    let minPortions = Number.POSITIVE_INFINITY

    for (const ing of dish.ingredients) {
      const item = stockById.get(ing.productId)
      const available = item?.validQuantity ?? 0
      const expired = item?.expiredQuantity ?? 0
      const daysLeft = item?.nearestValidDaysLeft ?? null
      const productName = item?.name ?? ing.productId
      const unit = item?.unit ?? 'кг'

      const isMissing = available + 1e-9 < ing.quantity
      const shortage = isMissing ? roundQty(ing.quantity - available) : 0
      const isUrgent = !isMissing && daysLeft !== null && daysLeft <= 2
      const portions = ing.quantity > 0 ? Math.floor((available + 1e-9) / ing.quantity) : 0

      if (portions < minPortions) minPortions = portions

      ingredientsResolved.push({
        productId: ing.productId,
        productName,
        unit,
        required: ing.quantity,
        available: roundQty(available),
        expired: roundQty(expired),
        shortage,
        daysLeft,
        isMissing,
        isUrgent,
      })

      if (isMissing) {
        missingIngredients.push({
          productId: ing.productId,
          productName,
          unit,
          required: ing.quantity,
          available: roundQty(available),
          expired: roundQty(expired),
          shortage,
        })
      } else if (isUrgent && daysLeft !== null) {
        urgentIngredients.push({
          productId: ing.productId,
          productName,
          daysLeft,
        })
      }
    }

    const available = missingIngredients.length === 0
    const maxPortions = available && Number.isFinite(minPortions) ? minPortions : 0
    urgentIngredients.sort((a, b) => a.daysLeft - b.daysLeft)

    return {
      ...dish,
      available,
      maxPortions,
      ingredientsResolved,
      missingIngredients,
      reason: buildMissingReason(missingIngredients),
      urgentIngredients: available ? urgentIngredients : [],
      isHotOffer: available && urgentIngredients.length > 0,
    }
  })
}
