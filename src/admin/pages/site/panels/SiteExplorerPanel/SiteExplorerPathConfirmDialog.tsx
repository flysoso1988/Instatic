import { useRef } from 'react'
import { Button } from '@ui/components/Button'
import { Dialog } from '@ui/components/Dialog'
import type { ExplorerPathChangePlan } from '@core/page-tree'
import { t as translateNow, useT, type TranslationKey } from '@admin/i18n'
import styles from './SiteExplorerPathConfirmDialog.module.css'

interface SiteExplorerPathConfirmDialogProps {
  plan: ExplorerPathChangePlan
  onCancel: () => void
  onConfirm: () => void
}

export function SiteExplorerPathConfirmDialog({
  plan,
  onCancel,
  onConfirm,
}: SiteExplorerPathConfirmDialogProps) {
  const t = useT()
  const confirmRef = useRef<HTMLButtonElement>(null)
  const hasBlockers = plan.blockers.length > 0
  const isDelete = plan.kind === 'delete'

  return (
    <Dialog
      open
      onClose={onCancel}
      tone={isDelete || hasBlockers ? 'danger' : 'neutral'}
      title={`${plan.operationLabel}?`}
      eyebrow={t('site.explorer.eyebrow')}
      size="lg"
      initialFocusRef={confirmRef}
      footer={
        <>
          <Button variant="secondary" size="sm" type="button" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
          <Button
            ref={confirmRef}
            variant={isDelete ? 'destructive' : 'primary'}
            size="sm"
            type="button"
            disabled={hasBlockers}
            onClick={onConfirm}
          >
            {isDelete ? t('common.delete') : t('site.explorer.apply')}
          </Button>
        </>
      }
    >
      <p className={styles.summary}>{summaryForPlan(plan)}</p>

      {hasBlockers && (
        <div role="alert" className={styles.blockers}>
          <p className={styles.groupTitle}>{t('site.explorer.pathDialog.cannotApply')}</p>
          <ul className={styles.list}>
            {plan.blockers.map((blocker) => (
              <li key={`${blocker.code}:${blocker.target}`} className={styles.listItem}>
                <span>{blocker.message}</span>
                <code className={styles.path}>{blocker.target}</code>
              </li>
            ))}
          </ul>
        </div>
      )}

      {plan.warnings.length > 0 && (
        <div className={styles.warnings}>
          <p className={styles.groupTitle}>{t('site.explorer.pathDialog.warnings')}</p>
          <ul className={styles.list}>
            {plan.warnings.map((warning) => (
              <li key={`${warning.code}:${warning.sourcePath ?? warning.message}`} className={styles.listItem}>
                <span>{warning.message}</span>
                {warning.sourcePath && <code className={styles.path}>{warning.sourcePath}</code>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {plan.kind === 'rewrite' ? (
        <div className={styles.changeGroup}>
          <p className={styles.groupTitle}>{t('site.explorer.pathDialog.pathChanges')}</p>
          <ul className={styles.changeList}>
            {plan.changes.map((change) => (
              <li key={change.id} className={styles.changeItem}>
                <span className={styles.label}>{change.label}</span>
                <code className={styles.path}>{change.from}</code>
                <span className={styles.arrow}>{t('site.explorer.pathDialog.to')}</span>
                <code className={styles.path}>{change.to}</code>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className={styles.changeGroup}>
          <p className={styles.groupTitle}>{t('site.explorer.pathDialog.deletedItems')}</p>
          <ul className={styles.changeList}>
            {plan.deletedItems.map((item) => (
              <li key={item.id} className={styles.changeItem}>
                <span className={styles.label}>{item.label}</span>
                <code className={styles.path}>{item.path}</code>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Dialog>
  )
}

function summaryForPlan(plan: ExplorerPathChangePlan): string {
  const section = translateNow(sectionLabelKey(plan.sectionId))
  if (plan.kind === 'delete') {
    const count = plan.deletedItems.length
    return translateNow('site.explorer.pathDialog.summaryDelete', {
      count,
      items: translateNow('site.explorer.pathDialog.items', { count }),
      section,
    })
  }
  const count = plan.changes.length
  return translateNow('site.explorer.pathDialog.summaryRewrite', {
    count,
    paths: translateNow('site.explorer.pathDialog.paths', { count }),
    section,
  })
}

function sectionLabelKey(sectionId: ExplorerPathChangePlan['sectionId']): TranslationKey {
  if (sectionId === 'pages') return 'site.explorer.sections.pages'
  if (sectionId === 'styles') return 'site.explorer.sections.styles'
  return 'site.explorer.sections.scripts'
}
