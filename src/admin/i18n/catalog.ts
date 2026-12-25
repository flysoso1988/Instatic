import type { DeepPartial } from './messages'
import type { Locale } from './locale'
import { en, type Messages } from './locales/en'

export type Catalog = DeepPartial<Messages>

/**
 * English ships with the runtime as the always-available fallback. Every other
 * locale is fetched on demand via a dynamic import so it lands in its own
 * chunk and stays off the admin entry bundle.
 */
const catalogs = new Map<Locale, Catalog>([['en', en]])
const pendingLoads = new Map<Locale, Promise<boolean>>()

const loaders: Record<Locale, () => Promise<Catalog>> = {
  en: () => Promise.resolve(en),
  'zh-CN': () => import('./locales/zh-CN').then((module) => module.zhCN),
}

export function getCatalog(locale: Locale): Catalog | undefined {
  return catalogs.get(locale)
}

export function isCatalogLoaded(locale: Locale): boolean {
  return catalogs.has(locale)
}

/**
 * Load a locale catalog into the registry. Resolves `false` (after logging) if
 * the chunk cannot be fetched; callers keep the current locale in that case.
 */
export function loadCatalog(locale: Locale): Promise<boolean> {
  if (catalogs.has(locale)) return Promise.resolve(true)
  const inFlight = pendingLoads.get(locale)
  if (inFlight) return inFlight

  const load = loaders[locale]()
    .then((catalog) => {
      catalogs.set(locale, catalog)
      return true
    })
    .catch((err: unknown) => {
      console.warn(`[admin:i18n] failed to load locale catalog "${locale}":`, err)
      return false
    })
    .finally(() => {
      pendingLoads.delete(locale)
    })

  pendingLoads.set(locale, load)
  return load
}
