import beefStewImg from '@/shared/assets/dishes/beef-stew.webp'
import chickenMushroomsImg from '@/shared/assets/dishes/chicken-mushrooms.webp'
import cutletsMashImg from '@/shared/assets/dishes/cutlets-mash.webp'
import meatballsCreamImg from '@/shared/assets/dishes/meatballs-cream.webp'
import meatloafCheeseImg from '@/shared/assets/dishes/meatloaf-cheese.webp'
import porkRibsImg from '@/shared/assets/dishes/pork-ribs.webp'
import steakPotatoImg from '@/shared/assets/dishes/steak-potato.webp'
import type { DishVisualMeta } from './types'

const DISH_META_BY_ID: Record<string, DishVisualMeta> = {
  '1': {
    price: 640,
    weight: '320 г',
    image: meatballsCreamImg,
    recipe: [
      { productId: '1', required: 150 },
      { productId: '5', required: 100 },
      { productId: '9', required: 100 },
      { productId: '6', required: 50 },
    ],
  },
  '2': {
    price: 560,
    weight: '310 г',
    image: chickenMushroomsImg,
    recipe: [
      { productId: '3', required: 200 },
      { productId: '5', required: 100 },
      { productId: '9', required: 100 },
    ],
  },
  '3': {
    price: 890,
    weight: '360 г',
    image: steakPotatoImg,
    recipe: [
      { productId: '2', required: 200 },
      { productId: '4', required: 250 },
      { productId: '6', required: 30 },
    ],
  },
  '4': {
    price: 780,
    weight: '380 г',
    image: porkRibsImg,
    recipe: [
      { productId: '2', required: 300 },
      { productId: '8', required: 100 },
      { productId: '6', required: 40 },
    ],
  },
  '5': {
    price: 540,
    weight: '330 г',
    image: cutletsMashImg,
    recipe: [
      { productId: '1', required: 150 },
      { productId: '4', required: 250 },
      { productId: '9', required: 50 },
      { productId: '6', required: 30 },
    ],
  },
  '6': {
    price: 690,
    weight: '340 г',
    image: beefStewImg,
    recipe: [
      { productId: '1', required: 200 },
      { productId: '4', required: 150 },
      { productId: '7', required: 80 },
      { productId: '6', required: 50 },
    ],
  },
  '7': {
    price: 620,
    weight: '290 г',
    image: meatloafCheeseImg,
    recipe: [
      { productId: '1', required: 200 },
      { productId: '2', required: 100 },
      { productId: '10', required: 50 },
      { productId: '8', required: 50 },
      { productId: '6', required: 30 },
    ],
  },
}

export function getDishMeta(dishId: number | string): DishVisualMeta {
  return (
    DISH_META_BY_ID[String(dishId)] ?? {
      price: 590,
      weight: '300 г',
      image: steakPotatoImg,
      recipe: [],
    }
  )
}
