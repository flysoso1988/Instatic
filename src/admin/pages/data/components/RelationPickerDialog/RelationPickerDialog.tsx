import { useState } from 'react'
import { useT } from '@admin/i18n'
import { useAsyncResource } from '@admin/lib/useAsyncResource'
import { Button } from '@ui/components/Button'
import { Dialog } from '@ui/components/Dialog'
import { EmptyState } from '@ui/components/EmptyState'
import { SearchBar } from '@ui/components/SearchBar'
import { SkeletonBlock } from '@ui/components/Skeleton'
import { listCmsDataRows } from '@core/persistence/cmsData'
import { readStringCell } from '@core/data/cells'
import type { DataRow, DataTable } from '@core/data/schemas'
import styles from './RelationPickerDialog.module.css'

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface RelationPickerDialogProps {
  open: boolean
  onClose: () => void
  targetTable: DataTable | null
  currentValue: string | string[] | null
  allowMultiple: boolean
  onPick: (next: string | string[] | null) => void
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function normalizeSelection(value: string | string[] | null): Set<string> {
  if (!value) return new Set()
  if (Array.isArray(value)) return new Set(value)
  return new Set([value])
}

function buildResult(selected: Set<string>, allowMultiple: boolean): string | string[] | null {
  if (selected.size === 0) return null
  const ids = [...selected]
  return allowMultiple ? ids : (ids[0] ?? null)
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function RelationPickerDialog({
  open,
  onClose,
  targetTable,
  currentValue,
  allowMultiple,
  onPick,
}: RelationPickerDialogProps) {
  const t = useT()
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Set<string>>(() => normalizeSelection(currentValue))

  // Load rows when the dialog opens (or the target table changes); resolve to
  // an empty list while closed so nothing is fetched in the background.
  const { data, loading, error: loadError } = useAsyncResource(
    () => (open && targetTable ? listCmsDataRows(targetTable.id) : Promise.resolve<DataRow[]>([])),
    [open, targetTable],
    { fallbackError: t('data.relationPicker.loadFailed') },
  )
  const rows: DataRow[] = data ?? []

  // Re-sync selection when the dialog opens or currentValue changes. Done by
  // adjusting state during render (tracking the previous open/value) rather
  // than in an effect — the React-recommended pattern, which avoids the
  // cascading re-render an effect-driven setState would trigger.
  const [prevOpen, setPrevOpen] = useState(open)
  const [prevCurrentValue, setPrevCurrentValue] = useState(currentValue)
  if (open !== prevOpen || currentValue !== prevCurrentValue) {
    setPrevOpen(open)
    setPrevCurrentValue(currentValue)
    if (open) setSelected(normalizeSelection(currentValue))
  }

  const primaryFieldId = targetTable?.primaryFieldId ?? ''

  const filteredRows = (() => {
    if (!search.trim()) return rows
    const q = search.trim().toLowerCase()
    return rows.filter((row) =>
      readStringCell(row.cells, primaryFieldId).toLowerCase().includes(q),
    )
  })()

  function toggleRow(rowId: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(rowId)) {
        next.delete(rowId)
      } else {
        if (!allowMultiple) {
          next.clear()
        }
        next.add(rowId)
      }
      return next
    })
  }

  function handleConfirm() {
    onPick(buildResult(selected, allowMultiple))
    onClose()
  }

  function handleClose() {
    setSearch('')
    onClose()
  }

  const title =
    targetTable == null
      ? t('data.relationPicker.title')
      : t('data.relationPicker.pick', {
          name: allowMultiple ? targetTable.pluralLabel : targetTable.singularLabel,
        })

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title={title}
      size="md"
      footer={
        <>
          <Button variant="ghost" size="sm" type="button" onClick={handleClose}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            type="button"
            onClick={handleConfirm}
            disabled={targetTable == null}
          >
            {t('common.confirm')}
          </Button>
        </>
      }
    >
      {targetTable == null ? (
        <EmptyState
          title={t('data.relationPicker.noTargetTitle')}
          description={t('data.relationPicker.noTargetDescription')}
          variant="centered"
        />
      ) : (
        <div className={styles.body}>
          <SearchBar
            value={search}
            onValueChange={setSearch}
            placeholder={t('data.relationPicker.searchPlaceholder', {
              noun: targetTable.pluralLabel.toLowerCase(),
            })}
            className={styles.search}
          />

          {loading && <SkeletonBlock minHeight={140} ariaLabel={t('data.relationPicker.loadingRows')} />}

          {!loading && loadError && (
            <EmptyState
              title={t('data.relationPicker.loadFailedTitle')}
              description={loadError}
              variant="card"
            />
          )}

          {!loading && !loadError && filteredRows.length === 0 && (
            <EmptyState
              title={search
                ? t('data.relationPicker.noMatches')
                : t('data.relationPicker.empty', { noun: targetTable.pluralLabel.toLowerCase() })}
              description={search ? t('data.relationPicker.tryDifferent') : undefined}
              variant="card"
            />
          )}

          {!loading && !loadError && filteredRows.length > 0 && (
            <div className={styles.list} role="listbox" aria-multiselectable={allowMultiple}>
              {filteredRows.map((row) => {
                const displayValue = readStringCell(row.cells, primaryFieldId) || row.id
                const isSelected = selected.has(row.id)
                return (
                  <Button
                    key={row.id}
                    variant="ghost"
                    size="sm"
                    pressed={isSelected}
                    fullWidth
                    align="start"
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => toggleRow(row.id)}
                  >
                    <span className={styles.rowLabel}>{displayValue}</span>
                  </Button>
                )
              })}
            </div>
          )}
        </div>
      )}
    </Dialog>
  )
}
