import type { TFunction } from '@admin/i18n'

export function greetingFor(displayName: string | null | undefined, t: TFunction): string {
  const hour = new Date().getHours()
  const name = displayName?.trim().split(' ')[0] || t('dashboard.greetingFallbackName')
  if (hour < 12) return t('dashboard.greetingMorning', { name })
  if (hour < 18) return t('dashboard.greetingAfternoon', { name })
  return t('dashboard.greetingEvening', { name })
}
