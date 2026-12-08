import { WarehouseProvider } from '@/entities/product'
import { DeliveriesPage } from '@/pages/deliveries'
import { DishesPage } from '@/pages/dishes'
import { InventoryPage } from '@/pages/inventory'
import { OrdersPage } from '@/pages/orders'
import { useHashRoute, type RouteKey } from '@/shared/utils'
import { AppLayout } from '@/widgets/app-layout'

function renderPage(route: RouteKey) {
  switch (route) {
    case 'inventory':
      return <InventoryPage />
    case 'deliveries':
      return <DeliveriesPage />
    case 'dishes':
      return <DishesPage />
    case 'orders':
      return <OrdersPage />
  }
}

function App() {
  const [route, navigate] = useHashRoute()

  return (
    <WarehouseProvider>
      <AppLayout activeRoute={route} onNavigate={navigate}>
        {renderPage(route)}
      </AppLayout>
    </WarehouseProvider>
  )
}

export default App
