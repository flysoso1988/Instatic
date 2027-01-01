/**
 * VersionHistoryDialog — the published versions of a row, newest first
 * (for pages, a republish of unchanged content is not listed again),
 * with "Restore" copying a version's content back into the draft on the
 * active branch. Restoring never publishes: the draft still goes live
 * through Publish (main) or a merge (branch).
 */
import { useEffect, useState } from 'react'
import { ArchiveRestoreSolidIcon } from 'pixel-art-icons/icons/archive-restore-solid'
import { t as translateNow, useFormat, useT, type TFunction } from '@admin/i18n'
import type { DataRow, DataRowVersionSummary } from '@core/data/schemas'
import { isAbortError } from '@core/http'
import { listCmsDataRowVersions, restoreCmsDataRowVersion } from '@core/persistence'
import { getErrorMessage } from '@core/utils/errorMessage'
import { Button } from '@ui/components/Button'
import { Dialog } from '@ui/components/Dialog'
import { Skeleton } from '@ui/components/Skeleton'
import { TagPill } from '@ui/components/TagPill'
import { pushToast } from '@ui/components/Toast'
import { cn } from '@ui/cn'
import styles from './VersionHistoryDialog.module.css'

interface VersionHistoryDialogProps {
  rowId: string
  /** "page", "post", … — used in copy. */
  entityLabel: string
  /** The row's current title, for the dialog eyebrow. */
  title?: string | null
  onClose: () => void
  /** Fires with the restored draft row. */
  onRestored?: (row: DataRow) => void
}

type FormatDate = (
  value: Date | number | string,
  options?: Intl.DateTimeFormatOptions,
) => string

function publishedAge(epochMs: number, t: TFunction, formatDate: FormatDate): string {
  const minutes = Math.floor((Date.now() - epochMs) / 60_000)
  if (minutes < 1) return t('shared.versionHistory.relative.justNow')
  if (minutes < 60) return t('shared.versionHistory.relative.minutesAgo', { count: minutes })
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t('shared.versionHistory.relative.hoursAgo', { count: hours })
  const days = Math.floor(hours / 24)
  if (days < 7) return t('shared.versionHistory.relative.daysAgo', { count: days })
  return formatDate(epochMs)
}

function publishedLabel(
  version: DataRowVersionSummary,
  t: TFunction,
  formatDate: FormatDate,
): string {
  const when = new Date(version.publishedAt)
  const valid = !Number.isNaN(when.getTime())
  const relative = valid ? publishedAge(when.getTime(), t, formatDate) : ''
  const absolute = valid
    ? formatDate(when, {
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
      })
    : ''
  const by = version.publishedByName
    ? t('shared.versionHistory.publishedBy', { name: version.publishedByName })
    : ''
  const published = t('shared.versionHistory.publishedWhen', { when: relative })
  return `${published}${by}${absolute ? ` · ${absolute}` : ''}`
}

export function VersionHistoryDialog({ rowId, entityLabel, title, onClose, onRestored }: VersionHistoryDialogProps) {
  const t = useT()
  const format = useFormat()
  const [versions, setVersions] = useState<DataRowVersionSummary[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)
  const [restoring, setRestoring] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    listCmsDataRowVersions(rowId, controller.signal)
      .then((next) => {
        if (!controller.signal.aborted) setVersions(next)
      })
      .catch((err: unknown) => {
        if (isAbortError(err) || controller.signal.aborted) return
        console.error('[versions] failed to load version history:', err)
        setLoadError(getErrorMessage(err, translateNow('shared.versionHistory.loadFailed')))
      })
    return () => controller.abort()
  }, [rowId])

  async function restore(version: DataRowVersionSummary): Promise<void> {
    if (restoring) return
    setRestoring(version.id)
    try {
      const row = await restoreCmsDataRowVersion(rowId, version.id)
      onRestored?.(row)
      onClose()
      pushToast({
        kind: 'success',
        title: translateNow('shared.versionHistory.restoredTitle', { number: version.versionNumber }),
        body: translateNow('shared.versionHistory.restoredBody', {
          entity: entityLabel,
          number: version.versionNumber,
        }),
      })
    } catch (err) {
      console.error('[versions] restore failed:', err)
      pushToast({
        kind: 'error',
        title: translateNow('shared.versionHistory.restoreFailed'),
        body: getErrorMessage(err, translateNow('shared.versionHistory.restoreFailedFallback')),
      })
    } finally {
      setRestoring(null)
      setConfirming(null)
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('shared.versionHistory.title')}
      eyebrow={title ?? undefined}
      size="md"
      footer={(
        <Button variant="primary" size="sm" type="button" onClick={onClose}>
          {t('common.done')}
        </Button>
      )}
    >
      {loadError ? (
        <p className={styles.error} role="alert">{loadError}</p>
      ) : !versions ? (
        <div
          className={styles.loading}
          aria-busy="true"
          aria-label={t('shared.versionHistory.loading')}
        >
          <Skeleton width="70%" height={14} radius={999} />
          <Skeleton width="55%" height={14} radius={999} />
        </div>
      ) : versions.length === 0 ? (
        <p className={styles.empty} data-testid="version-history-empty">
          {t('shared.versionHistory.empty', { entity: entityLabel })}
        </p>
      ) : (
        <ul
          className={styles.list}
          aria-label={t('shared.versionHistory.listAria')}
          data-testid="version-history-list"
        >
          {versions.map((version, index) => {
            const isLatest = index === 0
            const isConfirming = confirming === version.id
            const published = publishedLabel(version, t, format.date)
            return (
              <li key={version.id} className={cn(styles.row, isConfirming && styles.rowConfirm)} data-testid={`version-row-${version.versionNumber}`}>
                <span className={styles.icon} aria-hidden="true"><ArchiveRestoreSolidIcon size={12} /></span>
                <span className={styles.main}>
                  <span className={styles.label}>
                    {t('shared.versionHistory.versionLabel', { number: version.versionNumber })}
                    {isLatest && (
                      <TagPill label={t('shared.versionHistory.latest')} size="xs" className={styles.pill} />
                    )}
                  </span>
                  <span className={styles.meta}>
                    {isConfirming
                      ? t('shared.versionHistory.confirmReplace', { number: version.versionNumber })
                      : version.restorable
                        ? published
                        : `${published} · ${t('shared.versionHistory.notRestorable')}`}
                  </span>
                </span>
                {isConfirming ? (
                  <span className={styles.actions}>
                    <Button variant="ghost" size="xs" type="button" onClick={() => setConfirming(null)} disabled={restoring !== null}>
                      {t('common.cancel')}
                    </Button>
                    <Button
                      variant="primary"
                      size="xs"
                      type="button"
                      busy={restoring === version.id}
                      data-testid={`version-restore-confirm-${version.versionNumber}`}
                      onClick={() => { void restore(version) }}
                    >
                      {t('shared.versionHistory.restore')}
                    </Button>
                  </span>
                ) : (
                  <Button
                    variant="secondary"
                    size="xs"
                    type="button"
                    data-testid={`version-restore-${version.versionNumber}`}
                    disabled={!version.restorable}
                    onClick={() => setConfirming(version.id)}
                  >
                    {t('shared.versionHistory.restore')}
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Dialog>
  )
}
