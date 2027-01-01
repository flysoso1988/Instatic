/** Shared number and USD formatting for AI usage surfaces. */
import { formatNumber as formatLocaleNumber, t } from '@admin/i18n'

/** Whole-number with locale grouping, no fraction (e.g. token + chat counts). */
export function formatNumber(value: number): string {
  return formatLocaleNumber(value, { maximumFractionDigits: 0 })
}

/** USD spend: $0.00, the tiny-value label, else 2-dp grouped. */
export function formatCost(usd: number): string {
  if (usd === 0) return '$0.00'
  if (usd < 0.01) return t('ai.audit.lessThanCent')
  if (usd < 1) {
    return `$${formatLocaleNumber(usd, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }
  return `$${formatLocaleNumber(usd, { maximumFractionDigits: 2 })}`
}
