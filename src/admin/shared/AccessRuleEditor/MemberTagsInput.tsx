import { t as translateNow, useT } from '@admin/i18n'
import { isGrantableMemberTag } from '@core/members'
import { TagInput } from '@ui/components/TagInput'

/** A tag as members hold it: lower-case, no spaces. */
function normalizeTag(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, '-')
}

function tagProblem(tag: string): string | null {
  return isGrantableMemberTag(tag) ? null : translateNow('shared.accessRule.tagInvalid')
}

/** The member tags a rule asks for. A member needs any one of them. */
export function MemberTagsInput({
  value,
  onChange,
  disabled,
}: {
  value: readonly string[]
  onChange: (next: string[]) => void
  disabled?: boolean
}) {
  const t = useT()
  return (
    <TagInput
      value={value}
      onChange={onChange}
      ariaLabel={t('shared.accessRule.tagsAria')}
      placeholder={value.length === 0 ? t('shared.accessRule.tagsPlaceholderEmpty') : t('shared.accessRule.tagsPlaceholderMore')}
      normalize={normalizeTag}
      validate={tagProblem}
      maxTags={20}
      disabled={disabled}
    />
  )
}
