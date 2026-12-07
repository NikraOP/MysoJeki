import beefImg from '@/shared/assets/products/beef.png'
import carrotImg from '@/shared/assets/products/carrot.png'
import cheeseImg from '@/shared/assets/products/cheese.png'
import chickenImg from '@/shared/assets/products/chicken.png'
import creamImg from '@/shared/assets/products/cream.png'
import mushroomsImg from '@/shared/assets/products/mushrooms.png'
import onionImg from '@/shared/assets/products/onion.png'
import parsleyImg from '@/shared/assets/products/parsley.png'
import porkImg from '@/shared/assets/products/pork.png'
import potatoImg from '@/shared/assets/products/potato.png'
import tomatoSauceImg from '@/shared/assets/products/tomato-sauce.png'
import type { Product, ProductBatch } from './types'

function offsetDate(daysOffset: number): string {
  const date = new Date()
  date.setDate(date.getDate() + daysOffset)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export const MOCK_PRODUCTS: Product[] = [
  { id: 'beef', name: 'Говядина', category: 'meat', unit: 'кг', image: beefImg },
  { id: 'pork', name: 'Свинина', category: 'meat', unit: 'кг', image: porkImg },
  { id: 'chicken', name: 'Курица', category: 'meat', unit: 'кг', image: chickenImg },
  { id: 'potato', name: 'Картофель', category: 'vegetables', unit: 'кг', image: potatoImg },
  { id: 'carrot', name: 'Морковь', category: 'vegetables', unit: 'кг', image: carrotImg },
  { id: 'onion', name: 'Лук репчатый', category: 'vegetables', unit: 'кг', image: onionImg },
  { id: 'mushrooms', name: 'Шампиньоны', category: 'greens', unit: 'кг', image: mushroomsImg },
  { id: 'parsley', name: 'Петрушка', category: 'greens', unit: 'кг', image: parsleyImg },
  { id: 'cheese', name: 'Сыр твёрдый', category: 'dairy', unit: 'кг', image: cheeseImg },
  { id: 'cream', name: 'Сливки 20%', category: 'dairy', unit: 'л', image: creamImg },
  { id: 'tomato-sauce', name: 'Томатный соус', category: 'dairy', unit: 'л', image: tomatoSauceImg },
]

export const MOCK_BATCHES: ProductBatch[] = [
  // Говядина
  { id: 'b-beef-1', productId: 'beef', deliveryNumber: 'П-2401', receivedAt: offsetDate(-4), expiresAt: offsetDate(1), quantity: 6.5 },
  { id: 'b-beef-2', productId: 'beef', deliveryNumber: 'П-2408', receivedAt: offsetDate(-1), expiresAt: offsetDate(5), quantity: 12 },

  // Свинина
  { id: 'b-pork-1', productId: 'pork', deliveryNumber: 'П-2402', receivedAt: offsetDate(-3), expiresAt: offsetDate(2), quantity: 8 },
  { id: 'b-pork-2', productId: 'pork', deliveryNumber: 'П-2409', receivedAt: offsetDate(0), expiresAt: offsetDate(7), quantity: 14.5 },

  // Курица (есть просроченная партия)
  { id: 'b-chick-1', productId: 'chicken', deliveryNumber: 'П-2394', receivedAt: offsetDate(-7), expiresAt: offsetDate(-2), quantity: 3.5 },
  { id: 'b-chick-2', productId: 'chicken', deliveryNumber: 'П-2407', receivedAt: offsetDate(-2), expiresAt: offsetDate(3), quantity: 9.5 },

  // Картофель
  { id: 'b-pot-1', productId: 'potato', deliveryNumber: 'П-2398', receivedAt: offsetDate(-6), expiresAt: offsetDate(9), quantity: 18 },
  { id: 'b-pot-2', productId: 'potato', deliveryNumber: 'П-2410', receivedAt: offsetDate(-1), expiresAt: offsetDate(18), quantity: 25 },

  // Морковь
  { id: 'b-car-1', productId: 'carrot', deliveryNumber: 'П-2403', receivedAt: offsetDate(-5), expiresAt: offsetDate(2), quantity: 4 },
  { id: 'b-car-2', productId: 'carrot', deliveryNumber: 'П-2410', receivedAt: offsetDate(-1), expiresAt: offsetDate(14), quantity: 10 },

  // Лук репчатый
  { id: 'b-oni-1', productId: 'onion', deliveryNumber: 'П-2400', receivedAt: offsetDate(-5), expiresAt: offsetDate(12), quantity: 9 },
  { id: 'b-oni-2', productId: 'onion', deliveryNumber: 'П-2411', receivedAt: offsetDate(0), expiresAt: offsetDate(21), quantity: 11 },

  // Шампиньоны (истекают сегодня)
  { id: 'b-mush-1', productId: 'mushrooms', deliveryNumber: 'П-2404', receivedAt: offsetDate(-3), expiresAt: offsetDate(0), quantity: 2.8 },
  { id: 'b-mush-2', productId: 'mushrooms', deliveryNumber: 'П-2411', receivedAt: offsetDate(0), expiresAt: offsetDate(4), quantity: 5.5 },

  // Петрушка (есть просроченная партия)
  { id: 'b-pars-1', productId: 'parsley', deliveryNumber: 'П-2392', receivedAt: offsetDate(-8), expiresAt: offsetDate(-3), quantity: 0.4 },
  { id: 'b-pars-2', productId: 'parsley', deliveryNumber: 'П-2409', receivedAt: offsetDate(-1), expiresAt: offsetDate(4), quantity: 1.2 },

  // Сыр твёрдый
  { id: 'b-chs-1', productId: 'cheese', deliveryNumber: 'П-2399', receivedAt: offsetDate(-5), expiresAt: offsetDate(6), quantity: 3.4 },
  { id: 'b-chs-2', productId: 'cheese', deliveryNumber: 'П-2412', receivedAt: offsetDate(0), expiresAt: offsetDate(16), quantity: 5 },

  // Сливки 20% (есть просроченная партия)
  { id: 'b-crm-1', productId: 'cream', deliveryNumber: 'П-2395', receivedAt: offsetDate(-6), expiresAt: offsetDate(-1), quantity: 1.5 },
  { id: 'b-crm-2', productId: 'cream', deliveryNumber: 'П-2406', receivedAt: offsetDate(-2), expiresAt: offsetDate(2), quantity: 3 },
  { id: 'b-crm-3', productId: 'cream', deliveryNumber: 'П-2412', receivedAt: offsetDate(0), expiresAt: offsetDate(6), quantity: 4.5 },

  // Томатный соус
  { id: 'b-tom-1', productId: 'tomato-sauce', deliveryNumber: 'П-2405', receivedAt: offsetDate(-4), expiresAt: offsetDate(8), quantity: 5 },
  { id: 'b-tom-2', productId: 'tomato-sauce', deliveryNumber: 'П-2411', receivedAt: offsetDate(0), expiresAt: offsetDate(19), quantity: 6 },
]
