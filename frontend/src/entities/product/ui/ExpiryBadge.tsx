import { formatDaysLeft } from '../expiry'
import type { ExpiryStatus } from '../types'
import './ExpiryBadge.scss'

interface ExpiryBadgeProps {
  daysLeft: number
  status: ExpiryStatus
}

export function ExpiryBadge({ daysLeft, status }: ExpiryBadgeProps) {
  return (
    <span className={`expiry-badge expiry-badge--${status}`}>
      {formatDaysLeft(daysLeft)}
    </span>
  )
}
