/**
 * The heading above a diagnostics list: "3 errors · 1 warning".
 *
 * Its own module because `RuntimeDiagnosticsList.tsx` exports components, and
 * Fast Refresh only works when a component file exports nothing else.
 */
import { t as translateNow } from '@admin/i18n'

export function describeCounts(errors: number, warnings: number): string {
  const parts: string[] = []
  if (errors > 0) parts.push(translateNow('site.diagnostics.errors', { count: errors }))
  if (warnings > 0) parts.push(translateNow('site.diagnostics.warnings', { count: warnings }))
  return parts.join(' · ') || translateNow('site.diagnostics.noProblems')
}
