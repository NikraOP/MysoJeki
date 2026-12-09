import beefImg from '@/shared/assets/products/beef.webp'
import carrotImg from '@/shared/assets/products/carrot.webp'
import cheeseImg from '@/shared/assets/products/cheese.webp'
import chickenImg from '@/shared/assets/products/chicken.webp'
import creamImg from '@/shared/assets/products/cream.webp'
import mushroomsImg from '@/shared/assets/products/mushrooms.webp'
import onionImg from '@/shared/assets/products/onion.webp'
import parsleyImg from '@/shared/assets/products/parsley.webp'
import porkImg from '@/shared/assets/products/pork.webp'
import potatoImg from '@/shared/assets/products/potato.webp'
import tomatoSauceImg from '@/shared/assets/products/tomato-sauce.webp'
import type { ProductCategory } from './types'

export interface ProductVisualMeta {
  category: ProductCategory
  image: string
}

const META_BY_ID: Record<string, ProductVisualMeta> = {
  '1': { category: 'meat', image: beefImg },
  '2': { category: 'meat', image: porkImg },
  '3': { category: 'meat', image: chickenImg },
  '4': { category: 'vegetables', image: potatoImg },
  '5': { category: 'greens', image: mushroomsImg },
  '6': { category: 'vegetables', image: onionImg },
  '7': { category: 'vegetables', image: carrotImg },
  '8': { category: 'dairy', image: tomatoSauceImg },
  '9': { category: 'dairy', image: creamImg },
  '10': { category: 'dairy', image: cheeseImg },
  '11': { category: 'greens', image: parsleyImg },
}

const META_BY_NAME: Record<string, ProductVisualMeta> = {
  говядина: { category: 'meat', image: beefImg },
  свинина: { category: 'meat', image: porkImg },
  курица: { category: 'meat', image: chickenImg },
  картофель: { category: 'vegetables', image: potatoImg },
  грибы: { category: 'greens', image: mushroomsImg },
  шампиньоны: { category: 'greens', image: mushroomsImg },
  'лук репчатый': { category: 'vegetables', image: onionImg },
  морковь: { category: 'vegetables', image: carrotImg },
  'томатный соус': { category: 'dairy', image: tomatoSauceImg },
  сливки: { category: 'dairy', image: creamImg },
  сыр: { category: 'dairy', image: cheeseImg },
  петрушка: { category: 'greens', image: parsleyImg },
}

export function getProductMeta(id: number | string, name: string): ProductVisualMeta {
  return (
    META_BY_NAME[name.trim().toLowerCase()] ??
    META_BY_ID[String(id)] ?? { category: 'meat', image: beefImg }
  )
}
