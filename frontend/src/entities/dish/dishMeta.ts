import beefStewImg from '@/shared/assets/dishes/beef-stew.webp'
import chickenMushroomsImg from '@/shared/assets/dishes/chicken-mushrooms.webp'
import cutletsMashImg from '@/shared/assets/dishes/cutlets-mash.webp'
import meatballsCreamImg from '@/shared/assets/dishes/meatballs-cream.webp'
import meatloafCheeseImg from '@/shared/assets/dishes/meatloaf-cheese.webp'
import porkRibsImg from '@/shared/assets/dishes/pork-ribs.webp'
import steakPotatoImg from '@/shared/assets/dishes/steak-potato.webp'
import type { DishVisualMeta } from './types'

const DISH_META_BY_ID: Record<string, DishVisualMeta> = {
  '1': { price: 640, weight: '320 г', image: meatballsCreamImg },
  '2': { price: 560, weight: '310 г', image: chickenMushroomsImg },
  '3': { price: 890, weight: '360 г', image: steakPotatoImg },
  '4': { price: 780, weight: '380 г', image: porkRibsImg },
  '5': { price: 540, weight: '330 г', image: cutletsMashImg },
  '6': { price: 690, weight: '340 г', image: beefStewImg },
  '7': { price: 620, weight: '290 г', image: meatloafCheeseImg },
}

export function getDishMeta(dishId: number | string): DishVisualMeta {
  return (
    DISH_META_BY_ID[String(dishId)] ?? {
      price: 590,
      weight: '300 г',
      image: steakPotatoImg,
    }
  )
}
