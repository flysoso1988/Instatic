/**
 * Field-local validation for the page head settings editor: the reasons a
 * draft cannot be saved, shared by the field rows and the dialog's Save gate.
 */
import { t as translateNow } from '@admin/i18n'
import { RESERVED_PAGE_META_NAMES, type PageHeadMeta, type PageSeo } from '@core/page-tree'

const META_NAME_RE = /^[A-Za-z0-9][A-Za-z0-9:._-]*$/

export function metaNameProblem(entry: PageHeadMeta): string | null {
  const name = entry.name.trim()
  if (!name && !entry.content.trim()) return null
  if (!name) return translateNow('shared.pageSeo.metaTagNoName')
  if (!META_NAME_RE.test(name)) return translateNow('shared.pageSeo.metaTagInvalidName')
  if (RESERVED_PAGE_META_NAMES.has(name.toLowerCase())) {
    return translateNow('shared.pageSeo.metaTagReserved', { name })
  }
  return null
}

export function jsonLdProblem(text: string): string | null {
  if (!text.trim()) return null
  try {
    const parsed: unknown = JSON.parse(text)
    return parsed !== null && typeof parsed === 'object'
      ? null
      : translateNow('shared.pageSeo.jsonLdNotObject')
  } catch (_err) {
    // The parse error itself is noise to an author; the fix is the same.
    return translateNow('shared.pageSeo.jsonLdInvalid')
  }
}

/** The first reason the draft cannot be saved, or null. */
export function pageSeoProblem(value: PageSeo): string | null {
  for (const entry of value.meta ?? []) {
    const problem = metaNameProblem(entry)
    if (problem) return translateNow('shared.pageSeo.metaTagPrefix', { problem })
  }
  for (const block of value.jsonLd ?? []) {
    const problem = jsonLdProblem(block)
    if (problem) return translateNow('shared.pageSeo.structuredDataPrefix', { problem })
  }
  return null
}
