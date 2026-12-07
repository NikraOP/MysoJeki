import type { ReactNode } from 'react'
import { BrandLogo, NavIcon, SlidersIcon } from '@/shared/ui'
import { NAV_ITEMS, type RouteKey } from '@/shared/utils'
import './AppLayout.scss'

interface AppLayoutProps {
  activeRoute: RouteKey
  onNavigate: (route: RouteKey) => void
  children: ReactNode
}

export function AppLayout({ activeRoute, onNavigate, children }: AppLayoutProps) {
  const current = NAV_ITEMS.find((item) => item.key === activeRoute) ?? NAV_ITEMS[0]

  return (
    <div className="app-layout">
      <header className="app-layout__mobile-header">
        <a
          className="app-layout__mobile-brand"
          href="#/inventory"
          onClick={(e) => {
            e.preventDefault()
            onNavigate('inventory')
          }}
        >
          <BrandLogo variant="mobile" />
        </a>
        <span className="app-layout__mobile-section">{current.shortLabel}</span>
      </header>

      <aside className="app-layout__dock" aria-label="Боковая навигация">
        <a
          className="app-layout__dock-brand"
          href="#/inventory"
          aria-label="МясоЖеки — на главную"
          onClick={(e) => {
            e.preventDefault()
            onNavigate('inventory')
          }}
        >
          <BrandLogo variant="dock" />
        </a>

        <nav className="app-layout__dock-nav" aria-label="Разделы">
          {NAV_ITEMS.map((item) => {
            const isActive = item.key === activeRoute
            return (
              <a
                key={item.key}
                href={`#/${item.key}`}
                title={item.label}
                className={`app-layout__dock-link${isActive ? ' is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault()
                  onNavigate(item.key)
                }}
              >
                <span className="app-layout__dock-icon-box">
                  <NavIcon route={item.key} />
                </span>
                <span className="app-layout__dock-label">{item.label}</span>
              </a>
            )
          })}
        </nav>

        <div className="app-layout__dock-foot" aria-label="Этап разработки">
          <span className="app-layout__dock-icon-box">
            <SlidersIcon />
          </span>
          <span className="app-layout__dock-label app-layout__dock-foot-text">
            Этап 2 / Макет
          </span>
        </div>
      </aside>

      <main className="app-layout__main">
        <div key={activeRoute} className="app-layout__view">
          {children}
        </div>
      </main>

      <nav className="app-layout__mobile-nav" aria-label="Нижняя навигация">
        {NAV_ITEMS.map((item) => {
          const isActive = item.key === activeRoute
          return (
            <a
              key={item.key}
              href={`#/${item.key}`}
              className={`app-layout__mobile-link${isActive ? ' is-active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault()
                onNavigate(item.key)
              }}
            >
              <NavIcon route={item.key} className="app-layout__mobile-icon" />
              <span>{item.shortLabel}</span>
            </a>
          )
        })}
      </nav>
    </div>
  )
}
