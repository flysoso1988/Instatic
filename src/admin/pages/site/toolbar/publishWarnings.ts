/**
 * What the editor does with the warnings of a publish that succeeded.
 *
 * Today there is one kind: loops whose source nobody provides (its plugin
 * was disabled or removed, perhaps from another tab) published as empty
 * lists. The author is told, and the editor refetches the list of plugin
 * sources so the canvas shows those loops as unavailable too.
 *
 * Loaded on demand by `reportPublishWarnings`, for a publish that came back
 * with warnings.
 */
import type { CmsPublishResult, CmsPublishWarning } from '@core/persistence/responseSchemas'
import { pushToast } from '@ui/components/Toast'
import { requestLoopSourcesRefresh } from '@site/canvas/loopSourceEvents'
import { t as translateNow } from '@admin/i18n'

/** How many sources the toast names before it says "and N more". */
const NAMED = 2

function where(warning: CmsPublishWarning): string {
  const first = warning.pages[0]
  if (!first) return `“${warning.sourceId}”`
  if (warning.pageCount <= 1) {
    return translateNow('site.toolbar.publishWarnings.onPage', {
      source: warning.sourceId,
      page: first,
    })
  }
  const others = warning.pageCount - 1
  return translateNow('site.toolbar.publishWarnings.onPageAndOthers', {
    source: warning.sourceId,
    page: first,
    count: others,
  })
}

export function showPublishWarnings(result: CmsPublishResult): void {
  const warnings = result.warnings ?? []
  if (warnings.length === 0) return
  const total = Math.max(result.warningsTotal ?? 0, warnings.length)
  const named = warnings.slice(0, NAMED).map(where).join(', ')
  const more = total > NAMED
    ? translateNow('site.toolbar.publishWarnings.more', { count: total - NAMED })
    : ''
  pushToast({
    kind: 'warning',
    title: translateNow('site.toolbar.publishWarnings.title', { count: total }),
    body: total === 1
      ? translateNow('site.toolbar.publishWarnings.bodyOne', { named })
      : translateNow('site.toolbar.publishWarnings.bodyMany', { named, more }),
    location: 'site-editor',
  })
  requestLoopSourcesRefresh()
}
