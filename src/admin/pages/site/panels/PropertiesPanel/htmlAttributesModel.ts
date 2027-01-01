import {
  isEventHandlerAttributeName,
  isRenderableHtmlAttributeName,
  isReservedRuntimeDataAttributeName,
  normalizeHtmlAttributeName,
} from '@core/htmlAttributes'
import { t as translateNow } from '@admin/i18n'

export interface HtmlAttributeDraftRow {
  id: string
  name: string
  value: string
}

interface HtmlAttributeValidationResult {
  attributes: Record<string, string>
  errors: Record<string, string>
}

export function htmlAttributeRowsFromValue(value: unknown): HtmlAttributeDraftRow[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return []

  const rows: HtmlAttributeDraftRow[] = []
  for (const [rawName, rawValue] of Object.entries(value as Record<string, unknown>)) {
    if (typeof rawValue !== 'string') continue
    const name = normalizeHtmlAttributeName(rawName)
    if (!isRenderableHtmlAttributeName(name)) continue
    rows.push({ id: name, name, value: rawValue })
  }

  return rows
}

export function validateHtmlAttributeRows(
  rows: ReadonlyArray<HtmlAttributeDraftRow>,
): HtmlAttributeValidationResult {
  const attributes: Record<string, string> = {}
  const errors: Record<string, string> = {}
  const seen = new Set<string>()

  for (const row of rows) {
    const name = normalizeHtmlAttributeName(row.name)
    const hasName = name.length > 0
    const hasValue = row.value.length > 0

    if (!hasName && !hasValue) continue

    if (!hasName) {
      errors[row.id] = translateNow('site.properties.htmlAttributes.errors.missingName')
      continue
    }

    if (!isRenderableHtmlAttributeName(name)) {
      errors[row.id] = htmlAttributeNameError(name)
      continue
    }

    if (seen.has(name)) {
      errors[row.id] = translateNow('site.properties.htmlAttributes.errors.duplicateName')
      continue
    }

    seen.add(name)
    attributes[name] = row.value
  }

  return { attributes, errors }
}

export function htmlAttributesKey(attributes: Record<string, string>): string {
  return JSON.stringify(
    Object.entries(attributes).toSorted(([a], [b]) => a.localeCompare(b)),
  )
}

export function htmlAttributesValueKey(value: unknown): string {
  const rows = htmlAttributeRowsFromValue(value)
  const attributes = Object.fromEntries(rows.map((row) => [row.name, row.value]))
  return htmlAttributesKey(attributes)
}

function htmlAttributeNameError(name: string): string {
  if (name === 'class') return translateNow('site.properties.htmlAttributes.errors.classManaged')
  if (name === 'style') return translateNow('site.properties.htmlAttributes.errors.styleManaged')
  if (isEventHandlerAttributeName(name)) {
    return translateNow('site.properties.htmlAttributes.errors.eventHandler')
  }
  if (isReservedRuntimeDataAttributeName(name)) {
    return translateNow('site.properties.htmlAttributes.errors.reserved')
  }
  return translateNow('site.properties.htmlAttributes.errors.unsafe')
}
