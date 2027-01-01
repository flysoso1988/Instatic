/**
 * ReviewFooter — the review's decision bar. A manager decides here (keep or
 * delete the branch after merging, undo the last merge, decline, merge); a
 * requester waits or withdraws; everyone else asks for a merge; whoever may
 * delete the branch can drop its changes from here. Presentation
 * only: every action is a callback the page owns, and the page runs the
 * confirmations, step-ups, and toasts.
 */
import type { BranchMergeRecord, BranchMergeRequest, MergePlan } from '@core/branches'
import { Button } from '@ui/components/Button'
import { Switch } from '@ui/components/Switch'
import { GitMergeSolidIcon } from 'pixel-art-icons/icons/git-merge-solid'
import { TrashSolidIcon } from 'pixel-art-icons/icons/trash-solid'
import { useT } from '@admin/i18n'
import { relativeIsoAgo } from './reviewFormat'
import styles from './BranchReviewPage.module.css'

interface ReviewFooterProps {
  canManage: boolean
  plan: MergePlan
  request: BranchMergeRequest | null
  /** The newest merge into main not yet undone; shows the undo control. */
  lastMerge: BranchMergeRecord | null
  unresolvedCount: number
  busy: boolean
  userId: string
  deleteAfter: boolean
  onDeleteAfterChange: (value: boolean) => void
  onMerge: () => void
  onUndo: () => void
  onDecline: () => void
  onWithdraw: () => void
  onRequest: () => void
  /** May delete the branch (a manager, or its creator): shows *Drop changes*. */
  canDrop: boolean
  onDrop: () => void
}

export function ReviewFooter({
  canManage,
  plan,
  request,
  lastMerge,
  unresolvedCount,
  busy,
  userId,
  deleteAfter,
  onDeleteAfterChange,
  onMerge,
  onUndo,
  onDecline,
  onWithdraw,
  onRequest,
  canDrop,
  onDrop,
}: ReviewFooterProps) {
  const t = useT()
  const open = request?.status === 'open'
  const changeCountLabel = t('branch.counts.changes', { count: plan.changes.length })

  return (
    <footer className={styles.footer} data-testid="branch-review-footer">
      {canDrop && (
        <Button
          variant="secondary"
          size="sm"
          type="button"
          disabled={busy}
          tooltip={t('branch.review.dropTooltip')}
          onClick={onDrop}
          data-testid="review-drop"
        >
          <TrashSolidIcon size={12} aria-hidden="true" />
          <span>{t('branch.review.dropChanges')}</span>
        </Button>
      )}
      {canManage ? (
        <>
          <label className={styles.footerToggle}>
            <Switch checked={deleteAfter} onCheckedChange={onDeleteAfterChange} switchSize="sm" aria-label={t('branch.review.deleteAfter')} data-testid="review-delete-toggle" />
            <span>{t('branch.review.deleteAfter')}{deleteAfter ? t('branch.review.deleteAfterWarn') : ''}</span>
          </label>
          <span className={styles.footerStatus}>
            {plan.changes.length === 0
              ? lastMerge
                ? t('branch.review.lastMergedUndo', { when: relativeIsoAgo(lastMerge.createdAt) })
                : ''
              : unresolvedCount > 0
                ? t('branch.unresolvedDecision', { count: unresolvedCount })
                : t('branch.review.mergingWrites', { changes: changeCountLabel })}
          </span>
          {lastMerge && (
            <Button
              variant="secondary"
              size="sm"
              type="button"
              disabled={busy}
              tooltip={t('branch.review.undoTooltip')}
              onClick={onUndo}
              data-testid="review-undo-merge"
            >
              {t('branch.review.undoMerge')}
            </Button>
          )}
          {open && (
            <Button variant="secondary" size="sm" type="button" disabled={busy} onClick={onDecline} data-testid="review-decline-open">
              {t('branch.review.declineEllipsis')}
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            type="button"
            busy={busy}
            disabled={busy || plan.changes.length === 0 || unresolvedCount > 0}
            tooltip={plan.changes.length === 0 ? t('branch.review.nothingToMerge') : unresolvedCount > 0 ? t('branch.unresolvedTooltip', { count: unresolvedCount }) : undefined}
            onClick={onMerge}
            data-testid="review-merge"
          >
            <GitMergeSolidIcon size={12} aria-hidden="true" />
            <span>{t('branch.review.mergeCount', { changes: changeCountLabel })}</span>
          </Button>
        </>
      ) : open ? (
        <>
          <span className={styles.footerStatus}>{t('branch.review.waitingForManager')}</span>
          {request.requestedBy?.id === userId && (
            <Button
              variant="secondary"
              size="sm"
              type="button"
              busy={busy}
              onClick={onWithdraw}
              data-testid="review-withdraw"
            >
              {t('branch.review.withdrawRequest')}
            </Button>
          )}
        </>
      ) : (
        <>
          <span className={styles.footerStatus}>
            {request?.status === 'declined'
              ? t('branch.review.fixAndRequest')
              : request?.status === 'merged'
                ? t('branch.review.lastRequestMerged')
                : t('branch.review.requestWhenReady')}
          </span>
          <Button variant="primary" size="sm" type="button" disabled={busy || plan.changes.length === 0} tooltip={plan.changes.length === 0 ? t('branch.review.nothingToMergeYet') : undefined} onClick={onRequest} data-testid="review-request-open">
            {request?.status === 'declined' ? t('branch.review.requestMergeAgain') : t('branch.review.requestMerge')}
          </Button>
        </>
      )}
    </footer>
  )
}
