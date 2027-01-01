/**
 * Confirm deleting a branch. Deletion discards every unmerged change on the
 * branch, so it always confirms (independent of the "confirm before delete"
 * editor preference) and runs through step-up — the server re-verifies the
 * actor before dropping the rows.
 */
import { useState } from 'react'
import type { SiteBranch } from '@core/branches'
import { getErrorMessage } from '@core/utils/errorMessage'
import { deleteBranch } from '@admin/state/branchStore'
import { StepUpCancelledMessage, useStepUp } from '@admin/shared/StepUp'
import { Button } from '@ui/components/Button'
import { Dialog } from '@ui/components/Dialog'
import { pushToast } from '@ui/components/Toast'
import { t as translateNow, useT } from '@admin/i18n'

interface DeleteBranchDialogProps {
  branch: SiteBranch
  onClose: () => void
}

export function DeleteBranchDialog({ branch, onClose }: DeleteBranchDialogProps) {
  const t = useT()
  const { runStepUp } = useStepUp()
  const [busy, setBusy] = useState(false)

  async function confirmDelete(): Promise<void> {
    if (busy) return
    setBusy(true)
    try {
      await runStepUp(() => deleteBranch(branch.id))
      onClose()
      pushToast({ kind: 'success', title: translateNow('branch.deleted', { name: branch.name }) })
    } catch (err) {
      if (err instanceof Error && err.message === StepUpCancelledMessage) return
      console.error('[branches] delete failed:', err)
      pushToast({ kind: 'error', title: translateNow('branch.deleteFailed'), body: getErrorMessage(err, translateNow('branch.unknownError')) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      tone="danger"
      eyebrow={t('branch.deleteBranch')}
      title={t('branch.deleteTitle', { name: branch.name })}
      size="sm"
      footer={(
        <>
          <Button variant="ghost" size="sm" type="button" onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            type="button"
            busy={busy}
            onClick={() => { void confirmDelete() }}
            data-testid="branch-delete-confirm"
          >
            {t('branch.deleteBranch')}
          </Button>
        </>
      )}
    >
      <p>
        {t('branch.deleteBodyBefore')} <strong>{branch.name}</strong> {t('branch.deleteBodyAfter')}
      </p>
    </Dialog>
  )
}
