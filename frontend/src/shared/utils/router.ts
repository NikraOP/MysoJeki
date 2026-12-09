import { useCallback, useEffect, useState } from 'react'

export type RouteKey = 'inventory' | 'deliveries' | 'dishes' | 'orders'

export interface NavItem {
  key: RouteKey
  label: string
  shortLabel: string
  description: string
}

export const NAV_ITEMS: NavItem[] = [
  {
    key: 'inventory',
    label: 'Остатки',
    shortLabel: 'Остатки',
    description: 'Продукты на складе, партии и сроки годности',
  },
  {
    key: 'deliveries',
    label: 'Поставки',
    shortLabel: 'Поставки',
    description: 'Приём новых поставок и регистрация партий',
  },
  {
    key: 'dishes',
    label: 'Блюда и стоп-лист',
    shortLabel: 'Блюда',
    description: 'Доступность меню и причины стоп-листа',
  },
  {
    key: 'orders',
    label: 'Заказы',
    shortLabel: 'Заказы',
    description: 'Оформление заказов и списание со склада',
  },
]

const VALID_ROUTES = new Set<string>(NAV_ITEMS.map((item) => item.key))

function parseHash(): RouteKey {
  const raw = window.location.hash.replace(/^#\/?/, '').split(/[/?]/)[0]
  return VALID_ROUTES.has(raw) ? (raw as RouteKey) : 'inventory'
}

export function useHashRoute(): [RouteKey, (route: RouteKey) => void] {
  const [route, setRoute] = useState<RouteKey>(parseHash)

  useEffect(() => {
    if (!window.location.hash) {
      window.location.replace(`#/${parseHash()}`)
    }

    const onHashChange = () => setRoute(parseHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const navigate = useCallback((next: RouteKey) => {
    const target = `#/${next}`
    if (window.location.hash !== target) {
      window.location.hash = target
    } else {
      setRoute(next)
    }
  }, [])

  return [route, navigate]
}
