import { getCatalog } from './catalog'
import { DEFAULT_LOCALE, type Locale } from './locale'
import type { TranslationKey } from './locales/en'
import { isPluralMessages, type TranslateParams } from './messages'
import { getLocale } from './store'

const pluralRulesByLocale = new Map<Locale, Intl.PluralRules>()

function getPluralRules(locale: Locale): Intl.PluralRules {
  let rules = pluralRulesByLocale.get(locale)
  if (!rules) {
    rules = new Intl.PluralRules(locale)
    pluralRulesByLocale.set(locale, rules)
  }
  return rules
}

function lookup(catalog: unknown, key: string): unknown {
  let cursor: unknown = catalog
  for (const segment of key.split('.')) {
    if (typeof cursor !== 'object' || cursor === null || !(segment in cursor)) {
      return undefined
    }
    cursor = (cursor as Record<string, unknown>)[segment]
  }
  return cursor
}

function selectTemplate(
  value: unknown,
  locale: Locale,
  params?: TranslateParams,
): string | undefined {
  if (typeof value === 'string') return value
  if (!isPluralMessages(value)) return undefined

  const count = typeof params?.count === 'number' ? params.count : undefined
  if (count !== undefined) {
    const category = getPluralRules(locale).select(count)
    const exact = value.variants[category]
    if (typeof exact === 'string') return exact
  }
  const other = value.variants.other
  return typeof other === 'string' ? other : undefined
}

function resolveTemplate(
  locale: Locale,
  key: string,
  params?: TranslateParams,
): string | undefined {
  const fromActive = selectTemplate(lookup(getCatalog(locale), key), locale, params)
  if (fromActive !== undefined) return fromActive
  if (locale !== DEFAULT_LOCALE) {
    return selectTemplate(lookup(getCatalog(DEFAULT_LOCALE), key), DEFAULT_LOCALE, params)
  }
  return undefined
}

function interpolate(template: string, params?: TranslateParams): string {
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name]
    return value === undefined ? match : String(value)
  })
}

/**
 * Translate `key` for the active locale (or an explicit `locale` override).
 * Missing keys — and missing plural categories — fall back to English, then to
 * the key itself. Pass `{ count }` in `params` to select a plural variant.
 */
export function t(key: TranslationKey, params?: TranslateParams, locale?: Locale): string {
  const active = locale ?? getLocale()
  const template = resolveTemplate(active, key, params)
  if (template === undefined) return key
  return interpolate(template, params)
}
