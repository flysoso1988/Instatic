import { loadCatalog } from './catalog'
import {
  resolveInitialLocale,
  writeCachedLocale,
  type Locale,
} from './locale'

let currentLocale: Locale = resolveInitialLocale()
const listeners = new Set<() => void>()

function applyDocumentLang(locale: Locale): void {
  if (typeof document === 'undefined') return
  document.documentElement.lang = locale
}

function notify(): void {
  for (const listener of listeners) listener()
}

export function getLocale(): Locale {
  return currentLocale
}

export function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Set the active locale. The catalog for it must already be loaded. */
export function setLocale(locale: Locale): void {
  if (locale === currentLocale) {
    applyDocumentLang(locale)
    return
  }
  currentLocale = locale
  applyDocumentLang(locale)
  notify()
}

/**
 * Load `locale`'s catalog (if needed) and make it active. Returns whether the
 * switch succeeded; a missing chunk leaves the current locale untouched.
 */
export async function activateLocale(locale: Locale): Promise<boolean> {
  const loaded = await loadCatalog(locale)
  if (!loaded) return false
  setLocale(locale)
  return true
}

/**
 * Explicit user choice: activate the locale and mirror it into localStorage so
 * the next boot (and pre-login screens) pick it up synchronously.
 */
export async function changeLocale(locale: Locale): Promise<Locale> {
  const applied = await activateLocale(locale)
  if (applied) writeCachedLocale(locale)
  return applied ? locale : currentLocale
}

/**
 * Boot-time preparation. The initial locale (cached choice or browser match)
 * may not have its chunk loaded yet; awaiting this before the shell becomes
 * ready avoids a flash of English. On failure we fall back to English without
 * overwriting the cached preference, so the next load can retry.
 */
export async function ensureBootLocale(): Promise<Locale> {
  if (currentLocale !== 'en') {
    const loaded = await loadCatalog(currentLocale)
    if (!loaded) currentLocale = 'en'
  }
  applyDocumentLang(currentLocale)
  notify()
  return currentLocale
}
