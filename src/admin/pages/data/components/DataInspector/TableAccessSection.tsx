/**
 * Who may open a table's entry pages on the published site.
 *
 * Unlike the rest of the table settings this is not saved field by field: a
 * change takes effect on the live site at once, so it is made deliberately
 * with a Save button, behind the password prompt.
 */
import { t as translateNow, useT } from '@admin/i18n'
import { Alert } from '@ui/components/Alert'
import { useState, type ReactElement } from 'react'
import { useAsyncResource } from '@admin/lib/useAsyncResource'
import { AccessRuleEditor, isCompleteAccessRule } from '@admin/shared/AccessRuleEditor'
import { StepUpCancelledMessage, useStepUp } from '@admin/shared/StepUp'
import type { DataTable } from '@core/data/schemas'
import type { AccessRule } from '@core/members'
import { getCmsDataTableAccess, setCmsDataTableAccess } from '@core/persistence'
import { getErrorMessage } from '@core/utils/errorMessage'
import { Button } from '@ui/components/Button'
import { Section } from '@ui/components/Section'
import sectionStyles from '@ui/components/Section/Section.module.css'
import { pushToast } from '@ui/components/Toast'
import { LockSolidIcon } from 'pixel-art-icons/icons/lock-solid'
import styles from './DataInspector.module.css'

export function TableAccessSection({ table, canEdit }: { table: DataTable; canEdit: boolean }): ReactElement {
  const t = useT()
  const { runStepUp } = useStepUp()
  const { data: saved, error, refresh } = useAsyncResource(
    (signal) => getCmsDataTableAccess(table.id, signal),
    [table.id],
    { fallbackError: t('data.access.loadFailed') },
  )
  // The rule being edited, kept per table so switching tables starts clean.
  const [edit, setEdit] = useState<{ tableId: string; rule: AccessRule } | null>(null)
  const [saving, setSaving] = useState(false)
  const draft = edit?.tableId === table.id ? edit.rule : saved
  const dirty = saved !== null && draft !== null && JSON.stringify(saved) !== JSON.stringify(draft)

  async function save() {
    if (!draft) return
    setSaving(true)
    try {
      await runStepUp(() => setCmsDataTableAccess(table.id, draft))
      setEdit(null)
      refresh()
      pushToast({
        kind: 'success',
        title: translateNow('data.access.changedTitle'),
        body: translateNow('data.access.changedBody'),
      })
    } catch (err) {
      if (err instanceof Error && err.message === StepUpCancelledMessage) return
      console.error('[TableAccessSection] saving table access failed:', err)
      pushToast({
        kind: 'error',
        title: translateNow('data.access.changeFailedTitle'),
        body: getErrorMessage(err, translateNow('data.access.changeFailedFallback')),
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Section title={t('data.access.section')} icon={LockSolidIcon}>
      <div className={sectionStyles.sectionBody}>
        {error && <Alert tone="danger">{error}</Alert>}
        {draft && (
          <>
            <AccessRuleEditor
              value={draft}
              onChange={(rule) => setEdit({ tableId: table.id, rule })}
              disabled={!canEdit || saving}
              subject={t('data.access.subject', { noun: table.pluralLabel.toLowerCase() })}
            />
            <p className={styles.accessHint}>
              {canEdit ? t('data.access.hint') : t('data.access.noPermission')}
            </p>
            {canEdit && (
              <div className={styles.accessActions}>
                {dirty && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => setEdit(null)} disabled={saving}>
                    {t('data.access.discard')}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => void save()}
                  disabled={!dirty || !isCompleteAccessRule(draft)}
                  busy={saving}
                >
                  {t('data.access.save')}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </Section>
  )
}
