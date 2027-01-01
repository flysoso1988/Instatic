/**
 * ReviewChangeCard — the right-hand side of one timeline node: what the
 * change looks like. Pages get before/after frames, entries a field table,
 * tables their schema, the shell its settings, files a line diff. A change
 * with a conflict carries the decision strip on top.
 */
import { useState } from 'react'
import { Button } from '@ui/components/Button'
import type { MergeChange, MergeFieldChange, MergeResolution, MergeSchemaField } from '@core/branches'
import { countDiffLines, diffLines } from '@core/utils/lineDiff'
import { SegmentedControl } from '@ui/components/SegmentedControl'
import { TagPill } from '@ui/components/TagPill'
import { WarningDiamondSolidIcon } from 'pixel-art-icons/icons/warning-diamond-solid'
import { t as translateNow, useT } from '@admin/i18n'
import { PageCompare } from './PageCompare'
import { ACTION_TONE, ACTION_WORD, changeKindLabel, treeChangeLines, isPageChange } from './reviewFormat'
import styles from './BranchReviewPage.module.css'

interface ReviewChangeCardProps {
  branchId: string
  change: MergeChange
  resolution: MergeResolution | undefined
  canResolve: boolean
  onResolve: (resolution: MergeResolution) => void
}

function describeConflicts(conflicts: readonly string[]): string {
  if (conflicts.includes('(deleted)')) return translateNow('branch.review.conflictDeleted')
  const fields = conflicts.slice(0, 3).map((path) => path.replace(/^cells\./, '')).join(', ')
  return conflicts.length > 3
    ? translateNow('branch.review.conflictMore', { fields, count: conflicts.length - 3 })
    : translateNow('branch.review.conflictBoth', { fields })
}

function schemaStatusLabel(status: MergeSchemaField['status']): string {
  switch (status) {
    case 'same':
      return translateNow('branch.review.schemaStatus.same')
    case 'new':
      return translateNow('branch.review.schemaStatus.new')
    case 'changed':
      return translateNow('branch.review.schemaStatus.changed')
    case 'removed':
      return translateNow('branch.review.schemaStatus.removed')
  }
}

function ConflictStrip({ change, resolution, canResolve, onResolve }: Omit<ReviewChangeCardProps, 'branchId'>) {
  const t = useT()
  if (change.conflicts.length === 0) return null
  return (
    <div className={styles.conflictStrip} data-resolved={resolution ? 'true' : 'false'} data-testid={`review-conflict-${change.key}`}>
      <WarningDiamondSolidIcon size={14} aria-hidden="true" />
      <span className={styles.conflictText}>
        <strong>
          {resolution
            ? resolution === 'into' ? t('branch.review.resolvedKeepingMain') : t('branch.review.resolvedTakingBranch')
            : t('branch.review.conflictLabel')}
        </strong>{' '}
        {describeConflicts(change.conflicts)}
        {!canResolve && t('branch.review.managerDecides')}
      </span>
      {canResolve && (
        <SegmentedControl
          value={resolution}
          size="xs"
          aria-label={t('branch.resolveAria', { label: change.label })}
          options={[
            { value: 'into', label: t('branch.review.keepMain') },
            { value: 'from', label: t('branch.review.takeBranch') },
          ]}
          onChange={onResolve}
        />
      )}
    </div>
  )
}

const FIELD_PAGE_SIZE = 25

function FieldTable({ fields, action }: { fields: MergeFieldChange[]; action: MergeChange['action'] }) {
  const t = useT()
  const [visibleCount, setVisibleCount] = useState(FIELD_PAGE_SIZE)
  if (fields.length === 0) return <p className={styles.cardEmpty}>{t('branch.review.noFieldDiff')}</p>
  return (
    <table className={styles.fieldTable}>
      <thead>
        <tr>
          <th>{t('branch.review.colField')}</th>
          <th>{t('branch.compare.main')}</th>
          <th>{t('branch.compare.branch')}</th>
        </tr>
      </thead>
      <tbody>
        {fields.slice(0, visibleCount).map((field) => (
          <tr key={field.id} className={styles.fieldRow} data-changed="true" data-conflict={field.conflict ? 'true' : 'false'}>
            <td className={styles.fieldName}>{field.label}</td>
            <td className={styles.cellBefore}>
              {field.before ?? <span className={styles.cellEmpty}>{action === 'create' ? t('branch.review.cellNone') : t('branch.review.cellEmpty')}</span>}
            </td>
            <td className={styles.cellAfter}>
              {field.after ?? <span className={styles.cellEmpty}>{action === 'delete' ? t('branch.review.cellRemoved') : t('branch.review.cellEmpty')}</span>}
            </td>
          </tr>
        ))}
      </tbody>
      {visibleCount < fields.length && (
        <tfoot>
          <tr>
            <td colSpan={3}>
              <Button variant="ghost" size="sm" onClick={() => setVisibleCount(count => count + FIELD_PAGE_SIZE)}>
                {t('branch.review.showMore', { count: fields.length - visibleCount })}
              </Button>
            </td>
          </tr>
        </tfoot>
      )}
    </table>
  )
}

function fieldLines(fields: MergeFieldChange[]): string[] {
  return fields.map((field) => {
    if (field.before === null) return translateNow('branch.review.fieldSet', { field: field.label, value: field.after ?? '' })
    if (field.after === null) return translateNow('branch.review.fieldCleared', { field: field.label, value: field.before })
    return translateNow('branch.review.fieldChanged', { field: field.label, before: field.before, after: field.after })
  })
}

export function ReviewChangeCard({ branchId, change, resolution, canResolve, onResolve }: ReviewChangeCardProps) {
  const t = useT()
  const { detail } = change
  const header = (
    <div className={styles.cardHead}>
      <TagPill label={changeKindLabel(change)} size="xs" />
      <strong className={detail.kind === 'file' ? styles.mono : undefined}>{change.label}</strong>
      {detail.kind === 'file' && detail.pathBefore && (
        <span className={styles.cardPath}>{t('branch.review.wasPath', { path: detail.pathBefore })}</span>
      )}
      <span className={styles.spacer} />
      {detail.kind === 'file' && !detail.binary && <FileCounts before={detail.before ?? ''} after={detail.after ?? ''} />}
      <TagPill label={t(ACTION_WORD[change.action])} size="xs" tone={ACTION_TONE[change.action]} />
    </div>
  )

  let body
  if (detail.kind === 'row' && isPageChange(change)) {
    body = (
      <PageCompare
        branchId={branchId}
        rowId={change.logicalId}
        label={change.label}
        action={change.action}
        tree={detail.tree}
        fieldLines={fieldLines(detail.fields)}
        mainLabel={change.conflicts.length > 0 ? t('branch.compare.mainNow') : t('branch.compare.main')}
      />
    )
  } else if (detail.kind === 'row') {
    body = (
      <>
        <FieldTable fields={detail.fields} action={change.action} />
        {detail.tree && (
          <ul className={styles.changeList}>
            {treeChangeLines(detail.tree).map((line, index) => <li key={`${index}-${line}`}>{line}</li>)}
          </ul>
        )}
      </>
    )
  } else if (detail.kind === 'table') {
    body = (
      <>
        {detail.fields.length > 0 && <FieldTable fields={detail.fields} action={change.action} />}
        <ul className={styles.schemaList}>
          {detail.schema.map((field) => (
            <li key={field.id} className={styles.schemaRow}>
              <span>{field.label}</span>
              <span className={styles.schemaType}>{field.type}</span>
              <TagPill
                className={styles.schemaStatus}
                label={schemaStatusLabel(field.status)}
                size="xs"
                muted={field.status === 'same'}
                tone={field.status === 'new' ? 'success' : field.status === 'changed' ? 'warning' : field.status === 'removed' ? 'danger' : undefined}
              />
            </li>
          ))}
        </ul>
      </>
    )
  } else if (detail.kind === 'site') {
    body = <FieldTable fields={detail.fields} action={change.action} />
  } else if (detail.binary) {
    body = <p className={styles.cardEmpty}>{t('branch.review.binaryAsset', { type: detail.fileType })}</p>
  } else {
    body = <LineDiff before={detail.before ?? ''} after={detail.after ?? ''} />
  }

  return (
    <section className={styles.card} data-testid={`review-change-${change.key}`}>
      {header}
      <ConflictStrip change={change} resolution={resolution} canResolve={canResolve} onResolve={onResolve} />
      <div className={styles.cardBody}>{body}</div>
    </section>
  )
}

function FileCounts({ before, after }: { before: string; after: string }) {
  const counts = countDiffLines(diffLines(before, after))
  return (
    <span className={styles.fileCounts}>
      <span className={styles.add}>+{counts.additions}</span>
      {counts.deletions > 0 && <span className={styles.del}>−{counts.deletions}</span>}
    </span>
  )
}

function LineDiff({ before, after }: { before: string; after: string }) {
  const rows = diffLines(before, after)
  return (
    <div className={styles.diff}>
      {rows.map((row, index) => (
        <div key={index} className={styles.diffRow} data-type={row.type}>
          <span className={styles.diffNo}>{row.before ?? ''}</span>
          <span className={styles.diffNo}>{row.after ?? ''}</span>
          <span className={styles.diffSign}>{row.type === 'add' ? '+' : row.type === 'del' ? '−' : ''}</span>
          <span className={styles.diffCode}>{row.text || ' '}</span>
        </div>
      ))}
    </div>
  )
}
