/**
 * AccessRuleEditor: who may open a page or a table's entries. Used by the
 * page settings dialog and the table settings, so both read the same.
 */
import { useId } from 'react'
import { useT, type TranslationKey } from '@admin/i18n'
import type { AccessRule } from '@core/members'
import { Select } from '@ui/components/Select'
import { MemberTagsInput } from './MemberTagsInput'
import styles from './AccessRuleEditor.module.css'

type Level = AccessRule['level']
type OnDeny = 'login' | 'hide'

const LEVEL_OPTIONS: Array<{ value: Level; labelKey: TranslationKey }> = [
  { value: 'public', labelKey: 'shared.accessRule.levelAnyone' },
  { value: 'members', labelKey: 'shared.accessRule.levelMembers' },
  { value: 'tags', labelKey: 'shared.accessRule.levelTags' },
]

const ON_DENY_OPTIONS: Array<{ value: OnDeny; labelKey: TranslationKey }> = [
  { value: 'login', labelKey: 'shared.accessRule.onDenyLogin' },
  { value: 'hide', labelKey: 'shared.accessRule.onDenyHide' },
]

function isLevel(value: string): value is Level {
  return LEVEL_OPTIONS.some((option) => option.value === value)
}

/** The rule for a newly picked level, keeping what still applies from the old one. */
function withLevel(rule: AccessRule, level: Level): AccessRule {
  const onDeny: OnDeny = rule.level === 'public' ? 'login' : rule.onDeny
  if (level === 'public') return { level: 'public' }
  if (level === 'members') return { level: 'members', onDeny }
  return { level: 'tags', tags: rule.level === 'tags' ? rule.tags : [], onDeny }
}

export function AccessRuleEditor({
  value,
  onChange,
  disabled = false,
  /** What is being protected, as it reads in "Who can open this …". */
  subject,
}: {
  value: AccessRule
  onChange: (next: AccessRule) => void
  disabled?: boolean
  subject: string
}) {
  const t = useT()
  const levelId = useId()
  const denyId = useId()
  const levelOptions = LEVEL_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
  }))
  const onDenyOptions = ON_DENY_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
  }))

  return (
    <div className={styles.root}>
      <div className={styles.field}>
        <label htmlFor={levelId} className={styles.label}>
          {t('shared.accessRule.subjectLabel', { subject })}
        </label>
        <Select
          id={levelId}
          fieldSize="sm"
          value={value.level}
          options={levelOptions}
          disabled={disabled}
          onChange={(event) => {
            const level = event.currentTarget.value
            if (isLevel(level)) onChange(withLevel(value, level))
          }}
        />
      </div>

      {value.level === 'tags' && (
        <div className={styles.field}>
          <span className={styles.label}>{t('shared.accessRule.tagsLabel')}</span>
          <MemberTagsInput
            value={value.tags}
            disabled={disabled}
            onChange={(tags) => onChange({ ...value, tags })}
          />
        </div>
      )}

      {value.level !== 'public' && (
        <div className={styles.field}>
          <label htmlFor={denyId} className={styles.label}>
            {t('shared.accessRule.onDenyLabel')}
          </label>
          <Select
            id={denyId}
            fieldSize="sm"
            value={value.onDeny}
            options={onDenyOptions}
            disabled={disabled}
            onChange={(event) =>
              onChange({ ...value, onDeny: event.currentTarget.value === 'hide' ? 'hide' : 'login' })
            }
          />
          {value.onDeny === 'login' && (
            <p className={styles.hint}>{t('shared.accessRule.onDenyHint')}</p>
          )}
        </div>
      )}
    </div>
  )
}
