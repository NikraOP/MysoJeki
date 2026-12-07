import { PageHeader, PlaceholderPanel } from '@/shared/ui'

export function DeliveriesPage() {
  return (
    <>
      <PageHeader
        title="Поставки"
        subtitle={'Регистрация входящих поставок и\u00A0заведение партий продуктов'}
      />
      <PlaceholderPanel
        stage="Этап 4"
        summary="Форма приёма новых поставок"
        items={[
          'Номер и\u00A0дата поступления поставки',
          'Строки продуктов с\u00A0количеством и\u00A0сроком годности партии',
          'Отображение результата добавления и\u00A0заведённых партий',
        ]}
      />
    </>
  )
}
