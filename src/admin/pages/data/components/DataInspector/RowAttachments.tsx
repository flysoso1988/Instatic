import { Type } from '@sinclair/typebox'
import { t as translateNow, useT } from '@admin/i18n'
import { FormUploadStorageSchema, RowAttachmentSchema, type RowAttachment } from '@core/data/attachments'
import { apiRequest, apiBlobRequest } from '@core/http'
import { getErrorMessage } from '@core/utils/errorMessage'
import { useAsyncResource } from '@admin/lib/useAsyncResource'
import { Button } from '@ui/components/Button'
import { pushToast } from '@ui/components/Toast'
import { FormUploadStorageNotice } from './FormUploadStorageNotice'
import styles from './DataInspector.module.css'

const Envelope = Type.Object({
  attachments: Type.Array(RowAttachmentSchema),
  // Present when the row has files: how full the store for form uploads is.
  storage: Type.Optional(FormUploadStorageSchema),
})

export function RowAttachments({ rowId }: { rowId: string }) {
  const t = useT()
  const path = `/admin/api/cms/data/rows/${encodeURIComponent(rowId)}/attachments`
  const resource = useAsyncResource(
    (signal) => apiRequest(path, { schema: Envelope, signal }),
    [rowId],
    { fallbackError: t('data.inspector.attachmentsLoadFailed') },
  )
  async function download(file: RowAttachment) {
    try {
      const blob = await apiBlobRequest(`${path}/${encodeURIComponent(file.id)}`)
      if (blob.type !== 'application/octet-stream') throw new Error(translateNow('data.inspector.attachmentInvalid'))
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = file.filename
      anchor.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err) {
      pushToast({
        kind: 'error',
        title: translateNow('data.inspector.attachmentDownloadFailedTitle'),
        body: getErrorMessage(err, translateNow('data.inspector.attachmentDownloadFailedFallback')),
      })
    }
  }
  if (resource.error) return <div className={styles.section}><p role="status">{resource.error}</p><Button variant="ghost" onClick={resource.refresh}>{t('data.inspector.attachmentsRetry')}</Button></div>
  if (!resource.data?.attachments.length) return null
  return (
    <section className={styles.section} aria-label={t('data.inspector.attachmentsTitle')}>
      <h3>{t('data.inspector.attachmentsTitle')}</h3>
      {resource.data.storage && <FormUploadStorageNotice storage={resource.data.storage} />}
      {resource.data.attachments.map((file) => (
        <Button variant="ghost" key={file.id} onClick={() => download(file)} aria-label={t('data.inspector.attachmentDownloadAria', { filename: file.filename })}>
          {t('data.inspector.attachmentLabel', { filename: file.filename, size: Math.ceil(file.sizeBytes / 1024) })}
        </Button>
      ))}
    </section>
  )
}
