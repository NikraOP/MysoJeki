import beefStewImg from '@/shared/assets/dishes/beef-stew.png'
import chickenMushroomsImg from '@/shared/assets/dishes/chicken-mushrooms.png'
import cutletsMashImg from '@/shared/assets/dishes/cutlets-mash.png'
import meatballsCreamImg from '@/shared/assets/dishes/meatballs-cream.png'
import meatloafCheeseImg from '@/shared/assets/dishes/meatloaf-cheese.png'
import porkRibsImg from '@/shared/assets/dishes/pork-ribs.png'
import steakPotatoImg from '@/shared/assets/dishes/steak-potato.png'
import type { Dish } from './types'

export const MOCK_DISHES: Dish[] = [
  {
    id: 'steak-potato',
    name: 'Стейк с печёным картофелем',
    price: 890,
    weight: '360 г',
    image: steakPotatoImg,
    ingredients: [
      { productId: 'beef', quantity: 0.3 },
      { productId: 'potato', quantity: 0.25 },
      { productId: 'parsley', quantity: 0.02 },
    ],
  },
  {
    id: 'meatballs-cream',
    name: 'Тефтели в сливочном соусе',
    price: 640,
    weight: '320 г',
    image: meatballsCreamImg,
    ingredients: [
      { productId: 'beef', quantity: 0.2 },
      { productId: 'pork', quantity: 0.15 },
      { productId: 'cream', quantity: 0.25 },
      { productId: 'mushrooms', quantity: 0.15 },
      { productId: 'onion', quantity: 0.05 },
    ],
  },
  {
    id: 'pork-ribs',
    name: 'Свиные рёбра барбекю',
    price: 780,
    weight: '380 г',
    image: porkRibsImg,
    ingredients: [
      { productId: 'pork', quantity: 0.45 },
      { productId: 'tomato-sauce', quantity: 0.12 },
      { productId: 'onion', quantity: 0.06 },
    ],
  },
  {
    id: 'chicken-mushrooms',
    name: 'Курица с грибами и луком',
    price: 560,
    weight: '310 г',
    image: chickenMushroomsImg,
    ingredients: [
      { productId: 'chicken', quantity: 0.35 },
      { productId: 'mushrooms', quantity: 0.2 },
      { productId: 'onion', quantity: 0.08 },
    ],
  },
  {
    id: 'beef-stew',
    name: 'Рагу из говядины с овощами',
    price: 690,
    weight: '340 г',
    image: beefStewImg,
    ingredients: [
      { productId: 'beef', quantity: 0.3 },
      { productId: 'potato', quantity: 0.2 },
      { productId: 'carrot', quantity: 0.1 },
      { productId: 'tomato-sauce', quantity: 0.1 },
    ],
  },
  {
    id: 'meatloaf-cheese',
    name: 'Мясной рулет с сыром',
    price: 620,
    weight: '290 г',
    image: meatloafCheeseImg,
    ingredients: [
      { productId: 'pork', quantity: 0.25 },
      { productId: 'beef', quantity: 0.15 },
      { productId: 'cheese', quantity: 0.1 },
      { productId: 'onion', quantity: 0.05 },
    ],
  },
  {
    id: 'cutlets-mash',
    name: 'Котлеты с картофельным пюре',
    price: 540,
    weight: '330 г',
    image: cutletsMashImg,
    ingredients: [
      { productId: 'chicken', quantity: 0.25 },
      { productId: 'potato', quantity: 0.3 },
      { productId: 'cheese', quantity: 0.05 },
    ],
  },
]
