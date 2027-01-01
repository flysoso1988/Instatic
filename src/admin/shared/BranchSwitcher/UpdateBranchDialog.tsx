/**
 * UpdateBranchDialog — review what updating a branch from main will change,
 * decide every conflict, then apply. Merging into main has its own page
 * (`/admin/branches/:id/review`); this dialog only ever updates the branch.
 *
 * The plan comes from the server; the dialog never guesses. A change with
 * conflicts renders a two-way choice — keep this side or take the other —
 * and the primary action stays disabled until every conflict has a
 * decision. The server re-plans on apply, so a change that landed after
 * the reviewer looked surfaces as a fresh conflict instead of being
 * applied unseen.
 */
import { useEffect, useState } from 'react'
import { ArrowDownIcon } from 'pixel-art-icons/icons/arrow-down'
import {
  type MergeChange,
  type MergePlan,
  type MergeResolution,
  type SiteBranch,
} from '@core/branches'
import { isAbortError } from '@core/http'
import { getCmsBranchMergePlan } from '@core/persistence'
import { getErrorMessage } from '@core/utils/errorMessage'
import { mergeBranch } from '@admin/state/branchStore'
import { StepUpCancelledMessage, useStepUp } from '@admin/shared/StepUp'
import { useConfirmAction } from '@admin/shared/dialogs/ConfirmDeleteDialog'
import { Button } from '@ui/components/Button'
import { Dialog } from '@ui/components/Dialog'
import { SegmentedControl } from '@ui/components/SegmentedControl'
import { Skeleton } from '@ui/components/Skeleton'
import { TagPill } from '@ui/components/TagPill'
import { pushToast } from '@ui/components/Toast'
import { cn } from '@ui/cn'
import { t as translateNow, useT, type TranslationKey } from '@admin/i18n'
import styles from './UpdateBranchDialog.module.css'

interface UpdateBranchDialogProps {
  branch: SiteBranch
  onClose: () => void
}

const ACTION_LABEL_KEYS: Record<MergeChange['action'], TranslationKey> = {
  create: 'branch.update.actionNew',
  update: 'branch.update.actionChanged',
  delete: 'branch.update.actionRemoved',
}

function groupKey(change: MergeChange): string {
  if (change.kind === 'site') return 'site'
  if (change.kind === 'table') return 'tables'
  return change.tableName ? `entries:${change.tableName}` : 'entries'
}

function groupLabel(change: MergeChange): string {
  if (change.kind === 'site') return translateNow('branch.update.groupSite')
  if (change.kind === 'table') return translateNow('branch.update.groupTables')
  return change.tableName
    ? translateNow('branch.update.groupTableEntries', { table: change.tableName })
    : translateNow('branch.update.groupEntries')
}

function groupChanges(changes: MergeChange[]): Array<{ key: string; label: string; changes: MergeChange[] }> {
  const groups = new Map<string, { key: string; label: string; changes: MergeChange[] }>()
  for (const change of changes) {
    const key = groupKey(change)
    const group = groups.get(key)
    if (group) group.changes.push(change)
    else groups.set(key, { key, label: groupLabel(change), changes: [change] })
  }
  return [...groups.values()]
}

function describeConflicts(conflicts: string[]): string {
  if (conflicts.includes('(deleted)')) return translateNow('branch.update.conflictDeleted')
  const fields = conflicts.slice(0, 3).join(', ')
  return conflicts.length > 3
    ? translateNow('branch.update.conflictMore', { fields, count: conflicts.length - 3 })
    : translateNow('branch.update.conflictBoth', { fields })
}

export function UpdateBranchDialog({ branch, onClose }: UpdateBranchDialogProps) {
  const t = useT()
  const { runStepUp } = useStepUp()
  const confirmAction = useConfirmAction()
  const [plan, setPlan] = useState<MergePlan | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [resolutions, setResolutions] = useState<Record<string, MergeResolution>>({})
  const [busy, setBusy] = useState(false)

  const title = t('branch.update.title', { name: branch.name })
  const intoLabel = t('branch.update.keepBranch')
  const fromLabel = t('branch.update.takeMain')

  // Mounted fresh per open, so the plan state starts empty and needs no reset.
  useEffect(() => {
    const controller = new AbortController()
    getCmsBranchMergePlan(branch.id, 'update')
      .then((next) => {
        if (!controller.signal.aborted) setPlan(next)
      })
      .catch((err: unknown) => {
        if (isAbortError(err) || controller.signal.aborted) return
        console.error('[branches] merge plan failed:', err)
        setLoadError(getErrorMessage(err, translateNow('branch.update.compareFailed')))
      })
    return () => controller.abort()
  }, [branch.id])

  const unresolved = plan
    ? plan.changes.filter((change) => change.conflicts.length > 0 && !resolutions[change.key]).length
    : 0
  const total = plan?.changes.length ?? 0

  function apply(): void {
    if (!plan || busy || unresolved > 0) return
    confirmAction({
      title: t('branch.update.confirmTitle', { name: branch.name }),
      description: t('branch.update.confirmDescription', { count: total }),
      confirmLabel: t('branch.update.confirmLabel'),
      commit: () => { void applyUpdate() },
    })
  }

  async function applyUpdate(): Promise<void> {
    if (!plan) return
    setBusy(true)
    try {
      const result = await runStepUp(() => mergeBranch(branch.id, 'update', { resolutions }))
      onClose()
      const count = result.plan.changes.length
      pushToast({
        kind: 'success',
        title: translateNow('branch.update.updatedTitle', { name: branch.name }),
        body: translateNow('branch.update.updatedBody', { count }),
      })
    } catch (err) {
      if (err instanceof Error && err.message === StepUpCancelledMessage) return
      console.error('[branches] merge failed:', err)
      pushToast({
        kind: 'error',
        title: translateNow('branch.update.updateFailed'),
        body: getErrorMessage(err, translateNow('branch.update.unknownUpdateError')),
      })
      // A conflict that appeared after the plan was loaded: reload it.
      getCmsBranchMergePlan(branch.id, 'update').then(setPlan).catch(() => undefined)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={title}
      eyebrow={t('branch.update.eyebrow')}
      size="lg"
      footer={(
        <>
          <span className={styles.footerSpacer} aria-hidden="true" />
          <Button variant="ghost" size="sm" type="button" onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            type="button"
            busy={busy}
            disabled={!plan || total === 0 || unresolved > 0}
            tooltip={unresolved > 0 ? t('branch.unresolvedTooltip', { count: unresolved }) : undefined}
            data-testid="branch-merge-apply"
            onClick={apply}
          >
            <ArrowDownIcon size={12} aria-hidden="true" />
            <span>{t('branch.update.applyWithChanges', { count: total })}</span>
          </Button>
        </>
      )}
    >
      {loadError ? (
        <p className={styles.error} role="alert">{loadError}</p>
      ) : !plan ? (
        <div className={styles.loading} aria-busy="true" aria-label={t('branch.update.comparing')}>
          <Skeleton width="60%" height={14} radius={999} />
          <Skeleton width="80%" height={14} radius={999} />
          <Skeleton width="50%" height={14} radius={999} />
        </div>
      ) : total === 0 ? (
        <p className={styles.empty} data-testid="branch-merge-empty">
          {t('branch.update.upToDate', { name: branch.name })}
        </p>
      ) : (
        <>
          <p className={styles.summary} data-testid="branch-merge-summary">
            {t('branch.update.summary', { count: total })}
            {plan.conflictCount > 0 && (
              <>
                <strong>{t('branch.update.conflictCount', { count: plan.conflictCount })}</strong>
                {t('branch.update.needDecision', { count: plan.conflictCount })}
              </>
            )}
          </p>
          {groupChanges(plan.changes).map((group) => (
            <section key={group.key} className={styles.group} aria-label={group.label}>
              <h3 className={styles.groupTitle}>{group.label}</h3>
              <ul className={styles.list}>
                {group.changes.map((change) => {
                  const conflicted = change.conflicts.length > 0
                  return (
                    <li
                      key={change.key}
                      className={cn(styles.row, conflicted && styles.rowConflict)}
                      data-testid={`branch-merge-change-${change.key}`}
                    >
                      <span className={styles.action}>
                        <TagPill label={t(ACTION_LABEL_KEYS[change.action])} size="xs" />
                      </span>
                      <span className={styles.main}>
                        <span className={styles.label}>{change.label}</span>
                        {conflicted && (
                          <span className={styles.conflict}>{describeConflicts(change.conflicts)}</span>
                        )}
                      </span>
                      {conflicted && (
                        <SegmentedControl
                          value={resolutions[change.key]}
                          options={[
                            { value: 'into', label: intoLabel },
                            { value: 'from', label: fromLabel },
                          ]}
                          onChange={(next) => setResolutions((current) => ({ ...current, [change.key]: next }))}
                          size="xs"
                          aria-label={t('branch.resolveAria', { label: change.label })}
                        />
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </>
      )}
    </Dialog>
  )
}
