import { formatDate as formatLocalizedDate, formatNumber, t as translateNow } from '@admin/i18n'

/** Compact count, e.g. 15193062 → "15.2M", 4300 → "4.3K", 120300 → "120K". */
export function formatCount(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0'
  return formatNumber(value, { notation: 'compact', maximumSignificantDigits: 3 })
}

/** Relative age of an ISO timestamp: "today", "3d ago", "2mo ago", "4y ago". */
export function timeAgo(iso: string | null, now = Date.now()): string {
  if (!iso) return translateNow('common.unknown')
  const time = new Date(iso).getTime()
  if (Number.isNaN(time)) return translateNow('common.unknown')
  const days = Math.floor((now - time) / 86_400_000)
  if (days < 1) return translateNow('site.dependencies.time.today')
  if (days < 30) return translateNow('site.dependencies.time.daysAgo', { count: days })
  const months = Math.floor(days / 30)
  if (months < 12) return translateNow('site.dependencies.time.monthsAgo', { count: months })
  return translateNow('site.dependencies.time.yearsAgo', { count: Math.floor(days / 365) })
}

export function formatDate(iso: string | null): string {
  if (!iso) return translateNow('common.unknown')
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return translateNow('common.unknown')
  return formatLocalizedDate(date, { year: 'numeric', month: 'short', day: 'numeric' })
}
