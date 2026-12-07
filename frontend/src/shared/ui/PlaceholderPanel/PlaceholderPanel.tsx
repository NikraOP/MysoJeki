import './PlaceholderPanel.scss'

interface PlaceholderPanelProps {
  stage: string
  summary: string
  items: string[]
}

export function PlaceholderPanel({ stage, summary, items }: PlaceholderPanelProps) {
  return (
    <section className="placeholder-panel">
      <div className="placeholder-panel__head">
        <span className="placeholder-panel__stage">{stage}</span>
        <h2 className="placeholder-panel__summary">{summary}</h2>
      </div>
      <ol className="placeholder-panel__list">
        {items.map((item, idx) => (
          <li key={item} className="placeholder-panel__item">
            <span className="placeholder-panel__num">
              {String(idx + 1).padStart(2, '0')}
            </span>
            <span className="placeholder-panel__text">{item}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
