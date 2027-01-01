import { formatDate, t as translateNow } from '@admin/i18n'

function relativeAgo(ms: number): string {
  const minutes = Math.floor((Date.now() - ms) / 60_000)
  if (minutes < 1) return translateNow('branch.relative.justNow')
  if (minutes < 60) return translateNow('branch.relative.minutesAgo', { count: minutes })
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return translateNow('branch.relative.hoursAgo', { count: hours })
  const days = Math.floor(hours / 24)
  if (days < 7) return translateNow('branch.relative.daysAgo', { count: days })
  return formatDate(ms)
}

/** "updated just now" / "updated 3h ago" / "updated 12/03/2026". */
export function describeUpdated(isoTimestamp: string): string {
  const ms = Date.parse(isoTimestamp)
  if (Number.isNaN(ms) || ms <= 0) return ''
  return translateNow('branch.updatedAgo', { value: relativeAgo(ms) })
}
