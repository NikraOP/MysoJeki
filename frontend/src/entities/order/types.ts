export interface OrderDishLine {
  dishId: string
  dishName: string
  quantity: number
  price: number
}

export interface OrderShortage {
  productId: string
  productName: string
  unit: string
  required: number
  available: number
  shortage: number
}

export interface OrderRecord {
  id: string
  number: string
  createdAt: string
  status: 'accepted' | 'rejected'
  items: OrderDishLine[]
  totalPrice: number
  reason: string | null
  shortages: OrderShortage[]
}
