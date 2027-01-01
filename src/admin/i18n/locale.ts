import { ADMIN_LOCALES, type AdminLocale } from '@core/persistence/userPreferences'

export type Locale = AdminLocale

export const SUPPORTED_LOCALES = ADMIN_LOCALES
export const DEFAULT_LOCALE: Locale = 'en'
export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'English',
  'zh-CN': '简体中文',
}

/** localStorage key mirroring the last chosen admin locale (pre-login cache). */
export const LOCALE_STORAGE_KEY = 'instatic.admin.locale'

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value)
}

/** Match one BCP-47 tag against the supported locales (exact, then base language). */
export function matchLocale(tag: string): Locale | null {
  const normalized = tag.trim().replace(/_/g, '-').toLowerCase()
  if (!normalized) return null

  const exact = SUPPORTED_LOCALES.find((locale) => locale.toLowerCase() === normalized)
  if (exact) return exact

  const base = normalized.split('-')[0]
  const byLanguage = SUPPORTED_LOCALES.find(
    (locale) => locale.toLowerCase().split('-')[0] === base,
  )
  return byLanguage ?? null
}

/** First supported locale among a browser's language preference list. */
export function resolveLocaleFromTags(tags: readonly string[]): Locale | null {
  for (const tag of tags) {
    const matched = matchLocale(tag)
    if (matched) return matched
  }
  return null
}

export function detectBrowserLocale(): Locale | null {
  if (typeof navigator === 'undefined') return null
  const tags = [...(navigator.languages ?? []), navigator.language].filter(
    (tag): tag is string => typeof tag === 'string' && tag.length > 0,
  )
  return resolveLocaleFromTags(tags)
}

export function readCachedLocale(): Locale | null {
  if (typeof localStorage === 'undefined') return null
  try {
    const raw = localStorage.getItem(LOCALE_STORAGE_KEY)
    return isLocale(raw) ? raw : null
  } catch (_err) {
    // Storage can be unavailable (private mode / sandboxed iframe); fall back
    // to browser-language detection instead of breaking boot.
    return null
  }
}

export function writeCachedLocale(locale: Locale): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  } catch (_err) {
    // Best-effort cache; the server preference still persists the choice.
  }
}

export function resolveInitialLocale(): Locale {
  return readCachedLocale() ?? detectBrowserLocale() ?? DEFAULT_LOCALE
}
