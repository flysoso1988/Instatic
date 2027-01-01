import { useT } from '@admin/i18n'
import { formUploadStorageLevel, type FormUploadStorage } from '@core/data/attachments'
import { formatBytes } from '@core/utils/formatBytes'
import { Alert } from '@ui/components/Alert'

/**
 * Tells staff that the store for form uploads is running out, or has run
 * out and visitors' files are being refused. Renders nothing while there is
 * room, and while uploads are switched off on purpose.
 */
export function FormUploadStorageNotice({ storage }: { storage: FormUploadStorage }) {
  const t = useT()
  const level = formUploadStorageLevel(storage)
  if (level === 'ok') return null
  const used = t('data.inspector.storageUsed', {
    used: formatBytes(storage.usedBytes),
    limit: formatBytes(storage.limitBytes),
  })
  const remedy = t('data.inspector.storageRemedy')
  if (level === 'full') {
    return (
      <Alert tone="danger" title={t('data.inspector.storageFullTitle')}>
        {t('data.inspector.storageFullBody', { used, remedy })}
      </Alert>
    )
  }
  const percent = Math.floor((storage.usedBytes / storage.limitBytes) * 100)
  return (
    <Alert tone="warning" role="status" title={t('data.inspector.storageNearTitle', { percent })}>
      {t('data.inspector.storageNearBody', { used, remedy })}
    </Alert>
  )
}
