import { PageHeader, PlaceholderPanel } from '@/shared/ui'

export function OrdersPage() {
  return (
    <>
      <PageHeader
        title="Заказы"
        subtitle={'Оформление заказов, проверка ингредиентов и\u00A0списание со\u00A0склада'}
      />
      <PlaceholderPanel
        stage="Этап 6"
        summary="Форма оформления заказов"
        items={[
          'Выбор блюд и\u00A0количества порций для\u00A0заказа',
          'Результат проверки наличия ингредиентов и\u00A0списания по\u00A0FIFO',
          'Причина отказа и\u00A0недостающие ингредиенты при\u00A0нехватке',
        ]}
      />
    </>
  )
}
