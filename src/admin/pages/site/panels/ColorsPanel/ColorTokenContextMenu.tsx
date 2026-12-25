import {
  ContextMenu,
  ContextMenuItem,
  ContextMenuSeparator,
} from '@ui/components/ContextMenu'
import { ChevronDownIcon } from 'pixel-art-icons/icons/chevron-down'
import { ChevronUpIcon } from 'pixel-art-icons/icons/chevron-up'
import { Copy2SharpIcon } from 'pixel-art-icons/icons/copy-2-sharp'
import { TrashSolidIcon } from 'pixel-art-icons/icons/trash-solid'
import { useT } from '@admin/i18n'

interface ColorTokenContextMenuProps {
  x: number
  y: number
  canMoveUp: boolean
  canMoveDown: boolean
  onClose: () => void
  onDuplicate: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  onDelete: () => void
}

export function ColorTokenContextMenu({
  x,
  y,
  canMoveUp,
  canMoveDown,
  onClose,
  onDuplicate,
  onMoveUp,
  onMoveDown,
  onDelete,
}: ColorTokenContextMenuProps) {
  const t = useT()
  return (
    <ContextMenu x={x} y={y} ariaLabel={t('site.colors.contextMenuAria')} animateExit onClose={onClose}>
      <ContextMenuItem onClick={onDuplicate}>
        <span aria-hidden="true">
          <Copy2SharpIcon size={13} />
        </span>
        {t('site.colors.duplicate')}
      </ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuItem disabled={!canMoveUp} onClick={onMoveUp}>
        <span aria-hidden="true">
          <ChevronUpIcon size={13} />
        </span>
        {t('site.colors.moveUp')}
      </ContextMenuItem>
      <ContextMenuItem disabled={!canMoveDown} onClick={onMoveDown}>
        <span aria-hidden="true">
          <ChevronDownIcon size={13} />
        </span>
        {t('site.colors.moveDown')}
      </ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuItem danger onClick={onDelete}>
        <span aria-hidden="true">
          <TrashSolidIcon size={13} />
        </span>
        {t('common.remove')}
      </ContextMenuItem>
    </ContextMenu>
  )
}
