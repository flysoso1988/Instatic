import { useState } from 'react'
import type { MailTemplate } from '@core/mail'
import { Button } from '@ui/components/Button'
import { SearchBar } from '@ui/components/SearchBar'
import { Select } from '@ui/components/Select'
import { SettingsListSection } from '@admin/shared/SettingsWorkspace/SettingsListSection'
import { useT, type TranslationKey } from '@admin/i18n'
import styles from '../EmailPage.module.css'

function templateStatusKey(template: MailTemplate): TranslationKey | null {
  if (!template.sendingEnabled) return 'email.templates.status.sendingOff'
  if (!template.customised) return null
  return template.wordingProblem ? 'email.templates.status.notUsed' : 'email.templates.status.edited'
}

export function TemplateNavigation({ templates, selectedKey, onSelect }: {
  templates: MailTemplate[]
  selectedKey: string
  onSelect: (key: string) => void
}) {
  const t = useT()
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  const groups = [...new Set(templates.map((template) => template.group))].map((label) => ({
    label,
    items: templates.filter((template) => template.group === label),
  }))
  const visibleGroups = groups.map(({ label, items }) => ({
    label,
    items: items.filter((template) => `${label} ${template.label}`.toLowerCase().includes(query)),
  })).filter(({ items }) => items.length > 0)

  return (
    <>
      <aside className={styles.templateSidebar} aria-label={t('email.templates.navLabel')}>
        <SearchBar value={search} onValueChange={setSearch} placeholder={t('email.templates.search')} aria-label={t('email.templates.search')} />
        {visibleGroups.map(({ label, items }) => (
          <SettingsListSection key={label} label={label}>
            {items.map((template) => {
              const active = template.key === selectedKey
              const statusKey = templateStatusKey(template)
              const status = statusKey ? t(statusKey) : ''
              return (
                <Button key={template.key} variant={active ? 'secondary' : 'ghost'} size="sm" align="start" fullWidth active={active}
                  aria-current={active ? 'true' : undefined} className={styles.templateRow}
                  onClick={() => onSelect(template.key)}>
                  <span>{template.label}</span>
                  {status && <small>{status}</small>}
                </Button>
              )
            })}
          </SettingsListSection>
        ))}
        {visibleGroups.length === 0 && <p className={styles.hint} role="status">{t('email.templates.noMatches')}</p>}
      </aside>
      <div className={styles.templatePicker}>
        <Select aria-label={t('email.templates.chooseLabel')} value={selectedKey} onChange={(event) => onSelect(event.currentTarget.value)}>
          {groups.map(({ label, items }) => (
            <optgroup key={label} label={label}>
              {items.map((template) => {
                const statusKey = templateStatusKey(template)
                const status = statusKey ? t(statusKey) : ''
                return <option key={template.key} value={template.key}>{template.label}{status && ` · ${status}`}</option>
              })}
            </optgroup>
          ))}
        </Select>
      </div>
    </>
  )
}
