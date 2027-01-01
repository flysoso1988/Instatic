/**
 * BranchContextStrip — the band above the toolbar while a branch is active.
 *
 * Painted in the workspace surface colour so it reads as part of the canvas
 * rather than the toolbar chrome; the branch's identity tint lands on the
 * icon and name only. Carries the branch's own actions — everything that is
 * ABOUT the branch rather than about the page — and disappears on main.
 */
import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from '@admin/lib/routing'
import { ArrowDownIcon } from 'pixel-art-icons/icons/arrow-down'
import { CircleDotSolidIcon } from 'pixel-art-icons/icons/circle-dot-solid'
import { EditSolidIcon } from 'pixel-art-icons/icons/edit-solid'
import { EyeOffSolidIcon } from 'pixel-art-icons/icons/eye-off-solid'
import { GitBranchSolidIcon } from 'pixel-art-icons/icons/git-branch-solid'
import { GitMergeSolidIcon } from 'pixel-art-icons/icons/git-merge-solid'
import { LinkIcon } from 'pixel-art-icons/icons/link'
import { MoreHorizontalSolidIcon } from 'pixel-art-icons/icons/more-horizontal-solid'
import { ShareSolidIcon } from 'pixel-art-icons/icons/share-solid'
import { TrashSolidIcon } from 'pixel-art-icons/icons/trash-solid'
import { MAIN_BRANCH_ID, canActOnBranch, type BranchPreview, type SiteBranch } from '@core/branches'
import { getCmsBranchPreview, issueCmsBranchPreview, revokeCmsBranchPreview } from '@core/persistence'
import { isAbortError } from '@core/http'
import { getErrorMessage } from '@core/utils/errorMessage'
import { hasCapability } from '@admin/access'
import { useCurrentAdminUser } from '@admin/sessionContext'
import { switchBranch, useActiveBranch, useBranchStore } from '@admin/state/branchStore'
import { Button } from '@ui/components/Button'
import { ContextMenu, ContextMenuItem, ContextMenuSeparator } from '@ui/components/ContextMenu'
import { pushToast } from '@ui/components/Toast'
import { t as translateNow, useT } from '@admin/i18n'
import { branchAccentStyle } from './branchAccent'
import { describeUpdated } from './branchTime'
import styles from './BranchSwitcher.module.css'

const DeleteBranchDialog = lazy(() =>
  import('./DeleteBranchDialog').then((m) => ({ default: m.DeleteBranchDialog })),
)
const UpdateBranchDialog = lazy(() =>
  import('./UpdateBranchDialog').then((m) => ({ default: m.UpdateBranchDialog })),
)

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Clipboard access is blocked in some contexts; the URL still reaches
    // the user through the toast body.
    return false
  }
}

export function BranchContextStrip({ mobile }: { mobile: boolean }) {
  const current = useActiveBranch()
  if (current.id === MAIN_BRANCH_ID) return null
  // Keyed by branch so every piece of per-branch state (preview link, open
  // menus, dialogs) starts fresh on a switch instead of being reset by hand.
  return <BranchStripBody key={current.id} branch={current} mobile={mobile} />
}

function BranchStripBody({ branch: current, mobile }: { branch: SiteBranch; mobile: boolean }) {
  const t = useT()
  const user = useCurrentAdminUser()
  // Merge is a manager's call; everything else here belongs to whoever may
  // act on THIS branch: a manager, or the creator who forked it.
  const canManage = hasCapability(user, 'site.branches.manage')
  const canAuthor = canActOnBranch(user, current)
  const navigate = useNavigate()
  // The review page carries the real merge control in its footer, so the
  // strip's button only leads there and steps aside once you have arrived.
  const onReviewPage = useLocation().pathname.startsWith('/admin/branches/')
  const openManage = useBranchStore((state) => state.openManage)
  const [moreOpen, setMoreOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [preview, setPreview] = useState<BranchPreview | null>(null)
  const [sharing, setSharing] = useState(false)
  const [updateOpen, setUpdateOpen] = useState(false)
  const moreRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const controller = new AbortController()
    getCmsBranchPreview(current.id)
      .then((state) => {
        if (!controller.signal.aborted) setPreview(state)
      })
      .catch((err: unknown) => {
        if (isAbortError(err) || controller.signal.aborted) return
        console.error('[branches] failed to load the preview link state:', err)
      })
    return () => controller.abort()
  }, [current.id])

  const shareLabel = preview ? t('branch.strip.newPreviewLink') : t('branch.strip.sharePreview')
  const reviewLabel = canManage ? t('branch.strip.reviewMerge') : t('branch.strip.requestMerge')
  const actionSize = mobile ? 'sm' : 'xs'
  const updated = describeUpdated(current.updatedAt)
  const base = current.baseBranchId ?? MAIN_BRANCH_ID
  const meta = updated
    ? t('branch.metaFromUpdated', { branch: base, updated })
    : t('branch.metaFrom', { branch: base })

  async function share(): Promise<void> {
    if (sharing) return
    setSharing(true)
    try {
      const issued = await issueCmsBranchPreview(current.id)
      setPreview(issued.preview)
      const copied = await copyToClipboard(issued.url)
      pushToast({
        kind: 'success',
        title: translateNow(copied ? 'branch.strip.previewCopied' : 'branch.strip.previewReady'),
        body: preview
          ? translateNow('branch.strip.previewBodyPrevious', { url: issued.url })
          : translateNow('branch.strip.previewBody', { url: issued.url }),
      })
    } catch (err) {
      console.error('[branches] share preview failed:', err)
      pushToast({ kind: 'error', title: translateNow('branch.strip.previewCreateFailed'), body: getErrorMessage(err, translateNow('branch.unknownError')) })
    } finally {
      setSharing(false)
    }
  }

  async function revoke(): Promise<void> {
    try {
      await revokeCmsBranchPreview(current.id)
      setPreview(null)
      pushToast({ kind: 'success', title: translateNow('branch.strip.previewRevoked'), body: translateNow('branch.strip.previewRevokedBody') })
    } catch (err) {
      console.error('[branches] revoke preview failed:', err)
      pushToast({ kind: 'error', title: translateNow('branch.strip.previewRevokeFailed'), body: getErrorMessage(err, translateNow('branch.unknownError')) })
    }
  }

  return (
    <div
      className={styles.strip}
      style={branchAccentStyle(current)}
      role="region"
      aria-label={t('branch.strip.region', { name: current.name })}
      data-testid="branch-strip"
    >
      <GitBranchSolidIcon size={12} aria-hidden="true" className={styles.stripIcon} />
      <span className={styles.stripName}>{current.name}</span>
      <span className={styles.stripMeta}>{meta}</span>
      {preview && (
        <span className={styles.stripLinked} title={t('branch.strip.previewActiveTitle')} data-testid="branch-strip-preview-active">
          <LinkIcon size={12} aria-hidden="true" />
          <span>{t('branch.strip.previewActive')}</span>
        </span>
      )}
      <span className={styles.stripSpacer} aria-hidden="true" />

      {canAuthor && (
        <Button
          variant="secondary"
          size={actionSize}
          iconOnly={mobile}
          type="button"
          busy={sharing}
          aria-label={shareLabel}
          tooltip={preview ? t('branch.strip.shareTooltipNew') : t('branch.strip.shareTooltip')}
          tooltipSide="bottom"
          data-testid="branch-strip-share"
          onClick={() => { void share() }}
        >
          <ShareSolidIcon size={12} aria-hidden="true" />
          {!mobile && <span>{shareLabel}</span>}
        </Button>
      )}

      {!onReviewPage && (
        <Button
          variant="primary"
          size={actionSize}
          iconOnly={mobile}
          type="button"
          aria-label={reviewLabel}
          data-testid="branch-strip-merge"
          tooltip={canManage ? t('branch.strip.mergeTooltip') : t('branch.strip.mergeTooltipRequest')}
          tooltipSide="bottom"
          onClick={() => navigate(`/admin/branches/${encodeURIComponent(current.id)}/review`)}
        >
          <GitMergeSolidIcon size={12} aria-hidden="true" />
          {!mobile && <span>{reviewLabel}</span>}
        </Button>
      )}

      <Button
        ref={moreRef}
        variant="ghost"
        size={actionSize}
        type="button"
        iconOnly
        aria-label={t('branch.strip.moreActions')}
        aria-haspopup="menu"
        aria-expanded={moreOpen}
        active={moreOpen}
        data-testid="branch-strip-more"
        onClick={() => setMoreOpen((value) => !value)}
      >
        <MoreHorizontalSolidIcon size={12} aria-hidden="true" />
      </Button>

      {moreOpen && createPortal(
        <ContextMenu
          ariaLabel={t('branch.strip.actionsLabel')}
          onClose={() => setMoreOpen(false)}
          anchorRef={moreRef}
          side="bottom"
          align="end"
          width={240}
          zIndex={10000}
        >
          {canAuthor && (
            <ContextMenuItem
              data-testid="branch-strip-update"
              onClick={() => {
                setMoreOpen(false)
                setUpdateOpen(true)
              }}
            >
              <ArrowDownIcon size={12} aria-hidden="true" />
              <span>{t('branch.strip.updateFromMain')}</span>
            </ContextMenuItem>
          )}
          {canAuthor && (
            <ContextMenuItem
              onClick={() => {
                setMoreOpen(false)
                openManage(current.id)
              }}
            >
              <EditSolidIcon size={12} aria-hidden="true" />
              <span>{t('branch.strip.rename')}</span>
            </ContextMenuItem>
          )}
          {canAuthor && preview && (
            <ContextMenuItem
              data-testid="branch-strip-revoke"
              onClick={() => {
                setMoreOpen(false)
                void revoke()
              }}
            >
              <EyeOffSolidIcon size={12} aria-hidden="true" />
              <span>{t('branch.strip.revokePreview')}</span>
            </ContextMenuItem>
          )}
          <ContextMenuItem
            data-testid="branch-strip-switch-main"
            onClick={() => {
              setMoreOpen(false)
              switchBranch(MAIN_BRANCH_ID)
            }}
          >
            <CircleDotSolidIcon size={12} aria-hidden="true" />
            <span>{t('branch.strip.switchToMain')}</span>
          </ContextMenuItem>
          {canAuthor && (
            <>
              <ContextMenuSeparator />
              <ContextMenuItem
                danger
                data-testid="branch-strip-delete"
                onClick={() => {
                  setMoreOpen(false)
                  setDeleting(true)
                }}
              >
                <TrashSolidIcon size={12} aria-hidden="true" />
                <span>{t('branch.deleteBranch')}</span>
              </ContextMenuItem>
            </>
          )}
        </ContextMenu>,
        document.body,
      )}

      {deleting && (
        <Suspense fallback={null}>
          <DeleteBranchDialog branch={current} onClose={() => setDeleting(false)} />
        </Suspense>
      )}
      {updateOpen && (
        <Suspense fallback={null}>
          <UpdateBranchDialog branch={current} onClose={() => setUpdateOpen(false)} />
        </Suspense>
      )}
    </div>
  )
}
