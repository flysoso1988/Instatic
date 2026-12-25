import { useEffect, useRef, type ReactElement, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useT, type TFunction } from '@admin/i18n'
import {
  ContextMenu,
  ContextMenuItem,
  ContextMenuSeparator,
} from '@ui/components/ContextMenu'
import { ArrowDownIcon } from 'pixel-art-icons/icons/arrow-down'
import { ArrowUpIcon } from 'pixel-art-icons/icons/arrow-up'
import { BoxSolidIcon } from 'pixel-art-icons/icons/box-solid'
import { CopySolidIcon } from 'pixel-art-icons/icons/copy-solid'
import { EditSolidIcon } from 'pixel-art-icons/icons/edit-solid'
import { ExternalLinkSolidIcon } from 'pixel-art-icons/icons/external-link-solid'
import { LayoutSolidIcon } from 'pixel-art-icons/icons/layout-solid'
import { OpenSolidIcon } from 'pixel-art-icons/icons/open-solid'
import { TrashSolidIcon } from 'pixel-art-icons/icons/trash-solid'
import type { DataRow, DataRowStatus, DataTable } from '@core/data/schemas'
import { useBranchPublishGate } from '@admin/state/branchStore'

interface DataRowContextMenuProps {
  x: number
  y: number
  row: DataRow
  table: DataTable
  onClose: () => void
  onInspectRow: () => void
  onOpenRow?: (rowId: string) => void
  onDuplicateRow?: (row: DataRow) => void | Promise<void>
  onEditInContent?: (row: DataRow) => void
  onOpenInSiteEditor?: (row: DataRow) => void
  onSetRowStatus?: (rowId: string, status: DataRowStatus) => Promise<DataRow>
  onExportRows?: (rowIds: string[]) => void
  onDeleteRow?: (rowId: string) => void
}

interface PrimaryAction {
  label: string
  icon: ReactNode
  run: () => void
  opensRow?: boolean
}

function hasPublishWorkflow(table: DataTable): boolean {
  return table.kind === 'postType' || table.kind === 'page' || table.kind === 'component'
}

function primaryActionForRow(
  {
    row,
    table,
    onOpenRow,
    onEditInContent,
    onOpenInSiteEditor,
  }: Pick<
    DataRowContextMenuProps,
    'row' | 'table' | 'onOpenRow' | 'onEditInContent' | 'onOpenInSiteEditor'
  >,
  t: TFunction,
): PrimaryAction | null {
  if (table.kind === 'postType' && onEditInContent != null) {
    return {
      label: t('data.actions.editInContent'),
      icon: <ExternalLinkSolidIcon size={13} />,
      run: () => onEditInContent(row),
    }
  }

  if ((table.kind === 'page' || table.kind === 'component') && onOpenInSiteEditor != null) {
    return {
      label: t('data.actions.openInSiteEditor'),
      icon: <LayoutSolidIcon size={13} />,
      run: () => onOpenInSiteEditor(row),
    }
  }

  if (onOpenRow != null) {
    return {
      label: t('data.actions.openRow'),
      icon: <OpenSolidIcon size={13} />,
      run: () => onOpenRow(row.id),
      opensRow: true,
    }
  }

  return null
}

async function setRowStatusFromMenu(
  rowId: string,
  status: DataRowStatus,
  onSetRowStatus: (rowId: string, status: DataRowStatus) => Promise<DataRow>,
  onClose: () => void,
): Promise<void> {
  try {
    await onSetRowStatus(rowId, status)
    onClose()
  } catch (err) {
    console.error('[DataRowContextMenu] Set row status failed:', err)
  }
}

async function duplicateRowFromMenu(
  row: DataRow,
  onDuplicateRow: (row: DataRow) => void | Promise<void>,
  onClose: () => void,
): Promise<void> {
  try {
    await onDuplicateRow(row)
    onClose()
  } catch (err) {
    console.error('[DataRowContextMenu] Duplicate row failed:', err)
  }
}

export function DataRowContextMenu({
  x,
  y,
  row,
  table,
  onClose,
  onInspectRow,
  onOpenRow,
  onDuplicateRow,
  onEditInContent,
  onOpenInSiteEditor,
  onSetRowStatus,
  onExportRows,
  onDeleteRow,
}: DataRowContextMenuProps): ReactElement | null {
  const t = useT()
  const firstItemRef = useRef<HTMLButtonElement>(null)
  const primaryAction = primaryActionForRow(
    {
      row,
      table,
      onOpenRow,
      onEditInContent,
      onOpenInSiteEditor,
    },
    t,
  )
  const publishable = hasPublishWorkflow(table) && onSetRowStatus != null
  // Publishing only exists on main — the item stays listed but disabled with
  // the reason while a branch is active.
  const branchGate = useBranchPublishGate()

  useEffect(() => {
    firstItemRef.current?.focus()
  }, [])

  function runAndClose(action: () => void): void {
    action()
    onClose()
  }

  return createPortal(
    <ContextMenu x={x} y={y} ariaLabel={t('data.rowMenu.ariaLabel')} onClose={onClose}>
      {primaryAction !== null && (
        <ContextMenuItem
          ref={firstItemRef}
          onClick={() => runAndClose(primaryAction.run)}
        >
          <span aria-hidden="true">{primaryAction.icon}</span>
          {primaryAction.label}
        </ContextMenuItem>
      )}

      {!primaryAction?.opensRow && (
        <ContextMenuItem
          ref={primaryAction === null ? firstItemRef : undefined}
          onClick={() => runAndClose(onInspectRow)}
        >
          <span aria-hidden="true"><EditSolidIcon size={13} /></span>
          {t('data.actions.inspectRow')}
        </ContextMenuItem>
      )}

      {onDuplicateRow != null && (
        <ContextMenuItem
          onClick={() => {
            void duplicateRowFromMenu(row, onDuplicateRow, onClose)
          }}
        >
          <span aria-hidden="true"><CopySolidIcon size={13} /></span>
          {t('data.actions.duplicateRow')}
        </ContextMenuItem>
      )}

      {publishable && (
        <>
          <ContextMenuSeparator />
          <ContextMenuItem
            disabled={row.status === 'published' || branchGate.onBranch}
            tooltip={branchGate.reason ?? undefined}
            onClick={() => {
              void setRowStatusFromMenu(row.id, 'published', onSetRowStatus, onClose)
            }}
          >
            <span aria-hidden="true"><ArrowUpIcon size={13} /></span>
            {t('data.actions.publish')}
          </ContextMenuItem>
          <ContextMenuItem
            disabled={row.status === 'draft'}
            onClick={() => {
              void setRowStatusFromMenu(row.id, 'draft', onSetRowStatus, onClose)
            }}
          >
            <span aria-hidden="true"><EditSolidIcon size={13} /></span>
            {t('data.actions.moveToDraft')}
          </ContextMenuItem>
          <ContextMenuItem
            disabled={row.status === 'unpublished'}
            onClick={() => {
              void setRowStatusFromMenu(row.id, 'unpublished', onSetRowStatus, onClose)
            }}
          >
            <span aria-hidden="true"><BoxSolidIcon size={13} /></span>
            {t('data.actions.archive')}
          </ContextMenuItem>
        </>
      )}

      {(onExportRows != null || onDeleteRow != null) && <ContextMenuSeparator />}

      {onExportRows != null && (
        <ContextMenuItem onClick={() => runAndClose(() => onExportRows([row.id]))}>
          <span aria-hidden="true"><ArrowDownIcon size={13} /></span>
          {t('data.actions.exportRow')}
        </ContextMenuItem>
      )}

      {onDeleteRow != null && (
        <ContextMenuItem danger onClick={() => runAndClose(() => onDeleteRow(row.id))}>
          <span aria-hidden="true"><TrashSolidIcon size={13} /></span>
          {t('data.actions.deleteRow')}
        </ContextMenuItem>
      )}
    </ContextMenu>,
    document.body,
  )
}
