import { t as translateNow } from '@admin/i18n'
import type { AccessRule } from '@core/members'

/** One short line naming who may open something, for a marker or a tooltip. */
export function describeAccessRule(rule: AccessRule): string {
  if (rule.level === 'public') return translateNow('shared.accessRule.describeAnyone')
  if (rule.level === 'members') return translateNow('shared.accessRule.describeMembers')
  return rule.tags.length === 1
    ? translateNow('shared.accessRule.describeTagOne', { tag: rule.tags[0] ?? '' })
    : translateNow('shared.accessRule.describeTagMany', { tags: rule.tags.join(', ') })
}

/** A rule is ready to save once a tag rule names at least one tag. */
export function isCompleteAccessRule(rule: AccessRule): boolean {
  return rule.level !== 'tags' || rule.tags.length > 0
}
