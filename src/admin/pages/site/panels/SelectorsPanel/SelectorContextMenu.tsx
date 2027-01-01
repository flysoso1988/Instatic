import { ContextMenu, ContextMenuItem, ContextMenuSeparator } from '@ui/components/ContextMenu'
import { CloseIcon } from 'pixel-art-icons/icons/close'
import { Copy2SharpIcon } from 'pixel-art-icons/icons/copy-2-sharp'
import { TrashSolidIcon } from 'pixel-art-icons/icons/trash-solid'
import { EditSolidIcon } from 'pixel-art-icons/icons/edit-solid'
import { PaintBucketSolidIcon } from 'pixel-art-icons/icons/paint-bucket-solid'
import { useT } from '@admin/i18n'

interface SelectorContextMenuProps {
  x: number
  y: number
  allSelectedNodesHaveClass: boolean
  anySelectedNodeHasClass: boolean
  hasSelectedNodes: boolean
  assignable: boolean
  onClose: () => void
  onEdit: () => void
  onRename: () => void
  onDuplicate: () => void
  onApply: () => void
  onRemove: () => void
  onCopy: () => void
  onDelete: () => void
  locked: boolean
}

export function SelectorContextMenu({
  x,
  y,
  allSelectedNodesHaveClass,
  anySelectedNodeHasClass,
  hasSelectedNodes,
  assignable,
  onClose,
  onEdit,
  onRename,
  onDuplicate,
  onApply,
  onRemove,
  onCopy,
  onDelete,
  locked,
}: SelectorContextMenuProps) {
  const t = useT()
  return (
    <ContextMenu x={x} y={y} ariaLabel={t('site.selectors.contextMenuAria')} animateExit onClose={onClose}>
      <ContextMenuItem onClick={onEdit}>
        <span aria-hidden="true"><EditSolidIcon size={13} /></span>
        {locked ? t('site.selectors.viewUtility') : t('common.edit')}
      </ContextMenuItem>
      <ContextMenuItem disabled={locked} onClick={onRename}>
        <span aria-hidden="true"><EditSolidIcon size={13} /></span>
        {t('site.selectors.renameAction')}
      </ContextMenuItem>
      <ContextMenuItem disabled={locked} onClick={onDuplicate}>
        <span aria-hidden="true"><Copy2SharpIcon size={13} /></span>
        {t('site.selectors.duplicate')}
      </ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuItem disabled={!assignable || !hasSelectedNodes || allSelectedNodesHaveClass} onClick={onApply}>
        <span aria-hidden="true"><PaintBucketSolidIcon size={13} /></span>
        {t('site.selectors.applyToSelected')}
      </ContextMenuItem>
      <ContextMenuItem disabled={!assignable || !hasSelectedNodes || !anySelectedNodeHasClass} onClick={onRemove}>
        <span aria-hidden="true"><CloseIcon size={13} /></span>
        {t('site.selectors.removeFromSelected')}
      </ContextMenuItem>
      <ContextMenuItem onClick={onCopy}>
        <span aria-hidden="true"><Copy2SharpIcon size={13} /></span>
        {t('site.selectors.copySelector')}
      </ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuItem danger disabled={locked} onClick={onDelete}>
        <span aria-hidden="true"><TrashSolidIcon size={13} /></span>
        {t('common.delete')}
      </ContextMenuItem>
    </ContextMenu>
  )
}
