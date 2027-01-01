/**
 * Labels and grouping the merge review uses: how a change's kind and action
 * read, which filter a change belongs to, and short relative times.
 */
import type { MergeChange, MergeRequestStatus, MergeTreeDiff } from '@core/branches'
import { formatDate, t as translateNow, type TranslationKey } from '@admin/i18n'
import type { TagPillTone } from '@ui/components/TagPill'

export const REVIEW_FILTERS = ['all', 'pages', 'content', 'files', 'conflicts', 'comments'] as const
export type ReviewFilter = (typeof REVIEW_FILTERS)[number]

export const FILTER_LABEL_KEYS: Record<ReviewFilter, TranslationKey> = {
  all: 'branch.review.filters.all',
  pages: 'branch.review.filters.pages',
  content: 'branch.review.filters.content',
  files: 'branch.review.filters.files',
  conflicts: 'branch.review.filters.conflicts',
  comments: 'branch.review.filters.comments',
}

/** Rows of these tables render as pages (before/after frames). */
export function isPageChange(change: MergeChange): boolean {
  return change.kind === 'row' && change.tableId === 'pages'
}

export function changeKindLabel(change: MergeChange): string {
  if (change.kind === 'site') return translateNow('branch.review.kind.site')
  if (change.kind === 'file') return translateNow('branch.review.kind.file')
  if (change.kind === 'table') return translateNow('branch.review.kind.table')
  if (isPageChange(change)) return translateNow('branch.review.kind.page')
  return change.tableName
    ? translateNow('branch.review.kind.entryNamed', { table: change.tableName })
    : translateNow('branch.review.kind.entry')
}

export const ACTION_TONE: Record<MergeChange['action'], TagPillTone> = { create: 'success', update: 'warning', delete: 'danger' }
export const ACTION_WORD: Record<MergeChange['action'], TranslationKey> = {
  create: 'branch.review.action.create',
  update: 'branch.review.action.update',
  delete: 'branch.review.action.delete',
}

export function matchesFilter(change: MergeChange, filter: ReviewFilter, commentCount: number): boolean {
  switch (filter) {
    case 'all':
      return true
    case 'pages':
      return isPageChange(change)
    case 'content':
      return (change.kind === 'row' && !isPageChange(change)) || change.kind === 'table'
    case 'files':
      return change.kind === 'file' || change.kind === 'site'
    case 'conflicts':
      return change.conflicts.length > 0
    case 'comments':
      return commentCount > 0
  }
}

export function requestStatusLabel(status: MergeRequestStatus): string {
  switch (status) {
    case 'open':
      return translateNow('branch.review.statuses.open')
    case 'declined':
      return translateNow('branch.review.statuses.declined')
    case 'merged':
      return translateNow('branch.review.statuses.merged')
    case 'withdrawn':
      return translateNow('branch.review.statuses.withdrawn')
  }
}

/** The state badge's tone; a withdrawn request is plain (muted). */
export function requestStatusTone(status: MergeRequestStatus): TagPillTone | null {
  switch (status) {
    case 'open':
      return 'warning'
    case 'declined':
      return 'danger'
    case 'merged':
      return 'success'
    case 'withdrawn':
      return null
  }
}

function relativeStamp(ms: number, ago: boolean): string {
  const minutes = Math.floor((Date.now() - ms) / 60_000)
  if (minutes < 1) return translateNow(ago ? 'branch.relative.justNow' : 'branch.relative.now')
  if (minutes < 60) {
    return translateNow(ago ? 'branch.relative.minutesAgo' : 'branch.relative.minutes', { count: minutes })
  }
  const hours = Math.floor(minutes / 60)
  if (hours < 24) {
    return translateNow(ago ? 'branch.relative.hoursAgo' : 'branch.relative.hours', { count: hours })
  }
  const days = Math.floor(hours / 24)
  if (days < 7) {
    return translateNow(ago ? 'branch.relative.daysAgo' : 'branch.relative.days', { count: days })
  }
  return formatDate(ms)
}

/** "3m" / "2h" / "4d" from an ISO timestamp; empty when unparsable. */
export function relativeIso(iso: string): string {
  const ms = Date.parse(iso)
  if (Number.isNaN(ms)) return ''
  return relativeStamp(ms, false)
}

/** The same stamp as an age: "just now", "3m ago", or the date once older than a week. */
export function relativeIsoAgo(iso: string): string {
  const ms = Date.parse(iso)
  if (Number.isNaN(ms)) return ''
  return relativeStamp(ms, true)
}

/** Every comment on the request itself uses the empty key. */
export const REQUEST_ENTITY_KEY = ''

/**
 * "Changed Headline: text: “a” → “b”" for a node the tree diff lists as
 * changed, from the diff's own per-node details; "Changed Headline" without
 * them.
 */
export function changedNodeLine(tree: MergeTreeDiff, id: string): string {
  const label = tree.labels[id] ?? id
  const details = tree.details[id] ?? []
  return details.length > 0
    ? translateNow('branch.review.nodeChangedWithDetails', { label, details: details.join('; ') })
    : translateNow('branch.review.nodeChanged', { label })
}

/** The tree diff as the review's change list: added, changed, removed nodes. */
export function treeChangeLines(tree: MergeTreeDiff): string[] {
  return [
    ...tree.added.map((id) => translateNow('branch.review.nodeAdded', { label: tree.labels[id] ?? id })),
    ...tree.changed.map((id) => changedNodeLine(tree, id)),
    ...tree.removed.map((id) => translateNow('branch.review.nodeRemoved', { label: tree.labels[id] ?? id })),
  ]
}
