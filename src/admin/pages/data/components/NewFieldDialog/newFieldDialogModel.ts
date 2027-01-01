import { nanoid } from 'nanoid'
import { t as translateNow, type TranslationKey } from '@admin/i18n'
import type { DataFieldType } from '@core/data/schemas'

export interface DraftOption {
  id: string
  label: string
  value: string
}

export const FIELD_TYPE_OPTIONS: ReadonlyArray<{ value: DataFieldType; labelKey: TranslationKey }> = [
  { value: 'text', labelKey: 'data.fieldTypes.text' },
  { value: 'longText', labelKey: 'data.fieldTypes.longText' },
  { value: 'richText', labelKey: 'data.fieldTypes.richText' },
  { value: 'number', labelKey: 'data.fieldTypes.number' },
  { value: 'boolean', labelKey: 'data.fieldTypes.boolean' },
  { value: 'date', labelKey: 'data.fieldTypes.date' },
  { value: 'dateTime', labelKey: 'data.fieldTypes.dateTime' },
  { value: 'select', labelKey: 'data.fieldTypes.select' },
  { value: 'multiSelect', labelKey: 'data.fieldTypes.multiSelect' },
  { value: 'url', labelKey: 'data.fieldTypes.url' },
  { value: 'email', labelKey: 'data.fieldTypes.email' },
  { value: 'media', labelKey: 'data.fieldTypes.media' },
  { value: 'relation', labelKey: 'data.fieldTypes.relation' },
  { value: 'repeater', labelKey: 'data.fieldTypes.repeater' },
]

export const RICH_TEXT_FORMAT_OPTIONS: ReadonlyArray<{
  value: 'markdown' | 'html'
  labelKey: TranslationKey
}> = [
  { value: 'markdown', labelKey: 'data.options.richText.markdown' },
  { value: 'html', labelKey: 'data.options.richText.html' },
]

export const NUMBER_FORMAT_OPTIONS: ReadonlyArray<{
  value: 'number' | 'currency' | 'percent'
  labelKey: TranslationKey
}> = [
  { value: 'number', labelKey: 'data.options.numberFormat.number' },
  { value: 'currency', labelKey: 'data.options.numberFormat.currency' },
  { value: 'percent', labelKey: 'data.options.numberFormat.percent' },
]

export const MEDIA_KIND_OPTIONS: ReadonlyArray<{
  value: 'image' | 'video' | 'any'
  labelKey: TranslationKey
}> = [
  { value: 'any', labelKey: 'data.options.mediaKind.any' },
  { value: 'image', labelKey: 'data.options.mediaKind.image' },
  { value: 'video', labelKey: 'data.options.mediaKind.video' },
]

/**
 * Field ids must start with a lowercase letter so they stay safe as token
 * and binding keys, but the body accepts any letter case.
 *
 * camelCase is deliberately allowed: the storage schema puts no pattern on
 * `id` at all (`FieldCommonProps.id` is a bare `Type.String()`), the API
 * accepts camelCase today, and three of the built-in post-type fields —
 * `featuredMedia`, `seoTitle`, `seoDescription` — are themselves camelCase.
 * Rejecting it here was the only thing forcing a second convention into
 * tables that already carry the first.
 */
const FIELD_ID_PATTERN = /^[a-z][a-zA-Z0-9_]*$/

export function slugifyOptionValue(label: string): string {
  return label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

export function fieldIdFromLabel(label: string): string {
  const normalized = slugifyOptionValue(
    label.normalize('NFKD').replace(/\p{Diacritic}/gu, ''),
  )
  if (!normalized) return ''
  return /^[a-z]/.test(normalized) ? normalized : `field_${normalized}`
}

export function makeOption(label: string): DraftOption {
  return { id: nanoid(), label, value: slugifyOptionValue(label) }
}

export function fieldIdError(id: string, existingIds: string[]): string | null {
  if (!id) return null
  if (!FIELD_ID_PATTERN.test(id)) return translateNow('data.fields.idPattern')
  if (existingIds.includes(id)) return translateNow('data.fields.idInUse')
  return null
}
