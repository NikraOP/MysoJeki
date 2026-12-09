import './AsyncState.scss'

interface AsyncStateProps {
  isLoading: boolean
  error: string | null
  onRetry: () => void
  loadingText?: string
}

export function AsyncState({
  isLoading,
  error,
  onRetry,
  loadingText = 'Загружаем данные склада...',
}: AsyncStateProps) {
  if (isLoading) {
    return (
      <div className="async-state async-state--loading" role="status">
        <span className="async-state__dot" aria-hidden="true" />
        <span>{loadingText}</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="async-state async-state--error" role="alert">
        <div className="async-state__text">
          <strong className="async-state__title">Ошибка соединения с сервером</strong>
          <p className="async-state__message">{error}</p>
        </div>
        <button type="button" className="async-state__retry" onClick={onRetry}>
          Повторить
        </button>
      </div>
    )
  }

  return null
}
