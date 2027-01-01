import { getLocale } from '@admin/i18n'

export function formatSecurityDate(value: string): string {
  return new Date(value).toLocaleDateString(getLocale(), { day: 'numeric', month: 'short', year: 'numeric' })
}
