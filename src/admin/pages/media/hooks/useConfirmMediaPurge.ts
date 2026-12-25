import { t as translateNow } from '@admin/i18n'
import { useConfirmDelete } from '@admin/shared/dialogs/ConfirmDeleteDialog'
import type { CmsMediaAsset } from '@core/persistence/cmsMedia'

export function useConfirmMediaPurge(purgeAsset: (id: string) => Promise<void>) {
  const confirmDelete = useConfirmDelete()
  return (asset: Pick<CmsMediaAsset, 'id' | 'filename'>) => {
    confirmDelete({
      title: translateNow('media.confirmPurge.title', { name: asset.filename }),
      description: translateNow('media.confirmPurge.description'),
      confirmLabel: translateNow('media.actions.deletePermanently'),
      alwaysConfirm: true,
      commit: () => void purgeAsset(asset.id),
    })
  }
}
