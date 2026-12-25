/**
 * Message-catalog primitives for the admin i18n runtime.
 *
 * A catalog is a nested plain object whose leaves are either:
 *   - a plain string (with optional `{param}` placeholders), or
 *   - a `PluralMessages` node built with `plural(...)`, which carries one
 *     template per `Intl.PluralRules` category (`one`, `other`, ...).
 *
 * `MessageKey` flattens the English catalog shape into dotted key literals so
 * `t()` calls are checked at compile time. The English catalog is the single
 * source of truth; other locales are `DeepPartial<Messages>` and fall back to
 * English per missing key while they are being translated.
 */

export interface PluralMessages {
  readonly __plural: true
  readonly variants: Readonly<Record<string, string>>
}

export function plural<const V extends Record<string, string>>(variants: V): PluralMessages {
  return { __plural: true, variants }
}

export function isPluralMessages(value: unknown): value is PluralMessages {
  if (typeof value !== 'object' || value === null) return false
  return '__plural' in value && value.__plural === true && 'variants' in value
}

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends PluralMessages
    ? PluralMessages
    : T[K] extends string
      ? string
      : DeepPartial<T[K]>
}

export type MessageKey<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${K}`
    : T[K] extends PluralMessages
      ? `${Prefix}${K}`
      : MessageKey<T[K], `${Prefix}${K}.`>
}[keyof T & string]

export type TranslateParams = Record<string, string | number>
