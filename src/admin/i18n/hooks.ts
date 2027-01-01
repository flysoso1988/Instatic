import { useSyncExternalStore } from 'react'
import {
  compareText,
  formatDate,
  formatList,
  formatNumber,
  formatRelativeTime,
} from './format'
import type { Locale } from './locale'
import type { TranslationKey } from './locales/en'
import type { TranslateParams } from './messages'
import { getLocale, subscribeLocale } from './store'
import { t } from './translate'

export type TFunction = (key: TranslationKey, params?: TranslateParams) => string

export function useLocale(): Locale {
  return useSyncExternalStore(subscribeLocale, getLocale, getLocale)
}

/**
 * Subscribe the component to locale changes and return `t`. Components that
 * render translated text re-render in place when the locale switches.
 */
export function useT(): TFunction {
  const locale = useLocale()
  // Bind the current locale into the returned translator. React Compiler
  // memoizes the closure against `locale`, so expressions like t('a.b') in a
  // component recompute when the locale changes (a compiler-stable global `t`
  // would otherwise be cached across renders).
  return (key, params) => t(key, params, locale)
}

/** Locale-bound formatters; subscribes so date/number output re-renders too. */
export function useFormat() {
  const locale = useLocale()
  return {
    date: (value: Date | number | string, options?: Intl.DateTimeFormatOptions) =>
      formatDate(value, options, locale),
    number: (value: number, options?: Intl.NumberFormatOptions) =>
      formatNumber(value, options, locale),
    list: (values: readonly string[], options?: Intl.ListFormatOptions) =>
      formatList(values, options, locale),
    relativeTime: (
      value: number,
      unit: Intl.RelativeTimeFormatUnit,
      options?: Intl.RelativeTimeFormatOptions,
    ) => formatRelativeTime(value, unit, options, locale),
    compare: (a: string, b: string) => compareText(a, b, locale),
  }
}
