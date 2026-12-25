/**
 * ReplaceFileDialog — confirm + upload UI for swapping an asset's binary.
 *
 * Explains that the public URL stays the same (so every existing reference
 * picks up the new file), then lets the user pick a replacement of the same
 * type via `<FileUpload>`. The URL ends in the file's extension, so the
 * server refuses a different type; the dialog says so before the upload.
 * Submitting calls back into the workspace which runs the multipart POST to
 * /replace.
 */
import { useState, type ChangeEvent } from 'react'
import { t as translateNow, useT } from '@admin/i18n'
import { Button } from '@ui/components/Button'
import { Dialog } from '@ui/components/Dialog'
import { FileUpload } from '@ui/components/FileUpload'
import { UploadIcon } from 'pixel-art-icons/icons/upload'
import type { CmsMediaAsset } from '@core/persistence/cmsMedia'
import { formatBytes } from '@core/utils/formatBytes'
import styles from './ReplaceFileDialog.module.css'
import { getErrorMessage } from '@core/utils/errorMessage'

interface ReplaceFileDialogProps {
  asset: CmsMediaAsset
  open: boolean
  onClose: () => void
  onReplace: (file: File) => Promise<unknown>
}

// ---------------------------------------------------------------------------
// Module-level helper (extracted so the React Compiler can compile the
// component body — try/finally inside an async function prevents compilation).
// ---------------------------------------------------------------------------

async function confirmReplace(
  picked: File,
  onReplace: (file: File) => Promise<unknown>,
  setPicked: (file: File | null) => void,
  onClose: () => void,
  setError: (msg: string | null) => void,
  setBusy: (v: boolean) => void,
): Promise<void> {
  setBusy(true)
  setError(null)
  try {
    await onReplace(picked)
    setPicked(null)
    onClose()
  } catch (err) {
    setError(getErrorMessage(err, translateNow('media.replace.failed')))
  } finally {
    setBusy(false)
  }
}

export function ReplaceFileDialog({ asset, open, onClose, onReplace }: ReplaceFileDialogProps) {
  const t = useT()
  const [picked, setPicked] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function handlePick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null
    event.target.value = ''
    setPicked(file)
    setError(null)
  }

  // Browsers leave `type` empty for formats they don't know (some fonts);
  // the server checks those.
  const wrongType = picked !== null && picked.type !== '' && picked.type !== asset.mimeType

  async function handleConfirm() {
    if (!picked || wrongType) return
    await confirmReplace(picked, onReplace, setPicked, onClose, setError, setBusy)
  }

  function handleClose() {
    if (busy) return
    setPicked(null)
    setError(null)
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title={t('media.actions.replaceFile')}
      eyebrow={t('media.eyebrow')}
      size="md"
      footer={(
        <>
          <Button variant="ghost" onClick={handleClose} disabled={busy}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="primary"
            onClick={() => void handleConfirm()}
            disabled={!picked || wrongType || busy}
          >
            {busy ? t('media.replace.replacing') : t('media.actions.replaceFile')}
          </Button>
        </>
      )}
    >
      <p className={styles.body}>
        {t('media.replace.body')}
      </p>

      <dl className={styles.current}>
        <dt>{t('media.replace.currentFile')}</dt>
        <dd>{asset.filename} · {formatBytes(asset.sizeBytes)} · {asset.mimeType}</dd>
      </dl>

      <div className={styles.picker}>
        <FileUpload
          accept={asset.mimeType}
          onChange={handlePick}
          buttonProps={{
            variant: 'secondary',
            size: 'sm',
            'aria-label': t('media.replace.chooseAria'),
          }}
        >
          <UploadIcon size={13} />
          <span>{picked ? t('media.replace.chooseDifferent') : t('media.replace.choose')}</span>
        </FileUpload>

        {picked && (
          <p className={styles.picked} role="status">
            {t('media.replace.newFileLabel')}
            <strong>{picked.name}</strong>
            {t('media.replace.newFileSize', { size: formatBytes(picked.size) })}
          </p>
        )}
        {wrongType && (
          <p className={styles.error} role="alert">
            {t('media.replace.wrongType', {
              pickedType: picked?.type ?? '',
              mimeType: asset.mimeType,
            })}
          </p>
        )}
      </div>

      {error && (
        <p className={styles.error} role="alert">{error}</p>
      )}
    </Dialog>
  )
}
