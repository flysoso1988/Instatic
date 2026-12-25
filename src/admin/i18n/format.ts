import type { Locale } from './locale'
import { getLocale } from './store'

type DateInput = Date | number | string

function toDate(value: DateInput): Date {
  return value instanceof Date ? value : new Date(value)
}

export function formatDate(
  value: DateInput,
  options: Intl.DateTimeFormatOptions = {},
  locale: Locale = getLocale(),
): string {
  return new Intl.DateTimeFormat(locale, options).format(toDate(value))
}

export function formatNumber(
  value: number,
  options: Intl.NumberFormatOptions = {},
  locale: Locale = getLocale(),
): string {
  return new Intl.NumberFormat(locale, options).format(value)
}

export function formatList(
  values: readonly string[],
  options: Intl.ListFormatOptions = {},
  locale: Locale = getLocale(),
): string {
  return new Intl.ListFormat(locale, options).format(values)
}

export function formatRelativeTime(
  value: number,
  unit: Intl.RelativeTimeFormatUnit,
  options: Intl.RelativeTimeFormatOptions = {},
  locale: Locale = getLocale(),
): string {
  return new Intl.RelativeTimeFormat(locale, options).format(value, unit)
}

export function compareText(
  a: string,
  b: string,
  locale: Locale = getLocale(),
): number {
  return new Intl.Collator(locale).compare(a, b)
}
