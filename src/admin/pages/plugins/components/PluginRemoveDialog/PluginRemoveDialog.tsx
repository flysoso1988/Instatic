/**
 * `PluginRemoveDialog` — confirmation prompt for plugin uninstall.
 *
 * Built on the shared `<Dialog>` primitive. Doesn't go through the
 * `useConfirmDelete` hook because that hook is gated on the
 * `confirmBeforeDelete` editor preference (default off, for power-user
 * layer-delete flow). Plugin uninstall is a different class of destructive
 * action — drops DB rows, kills routes / hooks / canvas modules, removes
 * plugin records and on-disk assets — so it always confirms.
 *
 * `force` switches to the force-remove variant offered after a normal
 * uninstall failed on a lifecycle-hook error: the server skips the plugin's
 * own cleanup hooks, so the copy warns that external resources the plugin
 * set up may be left behind.
 */
import { Button } from '@ui/components/Button'
import { useT } from '@admin/i18n'
import { Dialog } from '@ui/components/Dialog'
import type { InstalledPlugin } from '@core/plugin-sdk'
import styles from './PluginRemoveDialog.module.css'

interface PluginRemoveDialogProps {
  plugin: InstalledPlugin
  force: boolean
  busy: boolean
  onClose: () => void
  onConfirm: () => void | Promise<void>
}

export function PluginRemoveDialog({
  plugin,
  force,
  busy,
  onClose,
  onConfirm,
}: PluginRemoveDialogProps) {
  const t = useT()
  return (
    <Dialog
      open
      onClose={busy ? () => {} : onClose}
      tone="danger"
      eyebrow={force ? t('plugins.removeDialog.forceEyebrow') : t('plugins.removeDialog.removeEyebrow')}
      title={plugin.name}
      footer={
        <>
          <Button
            variant="secondary"
            size="sm"
            type="button"
            onClick={onClose}
            disabled={busy}
          >
            {t('common.cancel')}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            type="button"
            onClick={() => void onConfirm()}
            disabled={busy}
          >
            {busy
              ? t('plugins.removeDialog.removing')
              : force
                ? t('plugins.removeAnyway')
                : t('plugins.removeDialog.removeEyebrow')}
          </Button>
        </>
      }
    >
      {force ? (
        <>
          <p className={styles.lead}>{t('plugins.removeDialog.forceLead')}</p>
          <ul className={styles.checklist}>
            <li>
              {t('plugins.removeDialog.skipBefore')} <code>deactivate</code>{' '}
              {t('plugins.removeDialog.hooksAnd')} <code>uninstall</code>{' '}
              {t('plugins.removeDialog.forceSkipAfter')}
            </li>
            <li>{t('plugins.removeDialog.forceDrop')}</li>
            <li>{t('plugins.removeDialog.deleteRecords')}</li>
            <li>
              {t('plugins.removeDialog.forceRemoveFilesBefore')}{' '}
              <code>uploads/plugins/{plugin.id}/</code>
              {t('plugins.removeDialog.sentencePeriod')}
            </li>
          </ul>
          <p className={styles.warning}>{t('plugins.removeDialog.forceWarning')}</p>
        </>
      ) : (
        <>
          <p className={styles.lead}>{t('plugins.removeDialog.removeLead')}</p>
          <ul className={styles.checklist}>
            <li>
              {t('plugins.removeDialog.runBefore')} <code>deactivate</code>{' '}
              {t('plugins.removeDialog.hooksAnd')} <code>uninstall</code>{' '}
              {t('plugins.removeDialog.runAfter')}
            </li>
            <li>{t('plugins.removeDialog.dropRuntime')}</li>
            <li>{t('plugins.removeDialog.deleteRecords')}</li>
            <li>
              {t('plugins.removeDialog.removeFilesBefore')}{' '}
              <code>{plugin.manifest.assetBasePath ?? 'uploads/plugins/…'}</code>
              {t('plugins.removeDialog.sentencePeriod')}
            </li>
          </ul>
          <p className={styles.note}>{t('plugins.removeDialog.packNote')}</p>
        </>
      )}
    </Dialog>
  )
}
