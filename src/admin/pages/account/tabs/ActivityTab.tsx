/**
 * Account → Sign-in history tab.
 *
 * Shows the user's recent login activity from `login_attempts` — successes,
 * failures, lockouts, and rate-limit hits, both `user_id`-matched rows and
 * pre-lookup attempts that mention the user's email.
 *
 * Append-only audit feed — distinct from the Active devices tab, which is a
 * live mutable list of session cookies. A failed attempt that never produced
 * a session still shows up here; a successful login from a device the user
 * later signed out still shows up here. The chip in the header section
 * surfaces a quick "N failed attempts in last 24h" forensic count so the
 * tab is visibly different from Active devices at a glance even when both
 * happen to contain a single row.
 *
 * The "suspicious activity" banner surfaces whenever there's a `locked` or
 * `rate_limited` event in the last 24 h — a low-cost nudge for the user to
 * review the attempt and change their password in Security.
 */
import { Alert } from '@ui/components/Alert'
import { useState } from 'react'
import { useAsyncResource } from '@admin/lib/useAsyncResource'
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeader,
  DataTableRow,
} from '@ui/components/DataTable'
import { SkeletonRows } from '@ui/components/Skeleton'
import {
  listCmsLoginActivity,
  type CmsLoginActivityEvent,
  type CmsLoginActivityResult,
} from '@core/persistence'
import { cn } from '@ui/cn'
import auditTable from '@admin/shared/AuditTable/AuditTable.module.css'
import { WorkspaceSection } from '@admin/shared/SettingsWorkspace/WorkspaceSection'
import styles from '../AccountPage.module.css'
import { EmptyState } from '@ui/components/EmptyState'
import { LockSolidIcon } from 'pixel-art-icons/icons/lock-solid'
import { useFormat, useT, type TranslationKey } from '@admin/i18n'

const LOOKBACK_24H_MS = 24 * 60 * 60 * 1000

const RESULT_LABEL_KEYS: Record<CmsLoginActivityResult, TranslationKey> = {
  success: 'account.activity.results.success',
  bad_password: 'account.activity.results.bad_password',
  no_user: 'account.activity.results.no_user',
  account_disabled: 'account.activity.results.account_disabled',
  locked: 'account.activity.results.locked',
  rate_limited: 'account.activity.results.rate_limited',
  mfa_failed: 'account.activity.results.mfa_failed',
}

function resultClass(result: CmsLoginActivityResult): string {
  switch (result) {
    case 'success':
      return styles.activityResultSuccess
    case 'locked':
    case 'rate_limited':
      return styles.activityResultLocked
    default:
      return styles.activityResultBad
  }
}

function isFailure(result: CmsLoginActivityResult): boolean {
  return result !== 'success'
}

function isWithin24h(event: CmsLoginActivityEvent, now: number): boolean {
  const ts = Date.parse(event.attemptedAt)
  if (Number.isNaN(ts)) return false
  return now - ts < LOOKBACK_24H_MS
}

function isRecentSuspicious(event: CmsLoginActivityEvent, now: number): boolean {
  if (event.result !== 'locked' && event.result !== 'rate_limited') return false
  return isWithin24h(event, now)
}

export function ActivityTab() {
  const t = useT()
  const format = useFormat()
  const { data, loading, error } = useAsyncResource(() => listCmsLoginActivity(), [], {
    fallbackError: t('account.activity.loadFailed'),
  })
  const events: CmsLoginActivityEvent[] = data ?? []
  // `now` is captured once at mount so the suspicious-banner threshold is
  // stable across renders. Calling `Date.now()` during render trips the
  // React 19 impure-call rule; the user-visible timestamps inside individual
  // rows are computed at format time, not against this anchor.
  const [mountedAt] = useState<number>(() => Date.now())

  const showSuspiciousBanner = events.some((event) => isRecentSuspicious(event, mountedAt))

  const failedIn24h = events.filter(
    (event) => isFailure(event.result) && isWithin24h(event, mountedAt),
  ).length

  return (
    <WorkspaceSection title={t('account.activity.title')} actions={
      failedIn24h > 0 && (
        <span
          className={`${styles.badge} ${styles.activityFailureBadge}`}
          data-testid="account-activity-failed-count"
        >
          {t('account.activity.failedIn24h', { count: failedIn24h })}
        </span>
      )
    }>
      {error && <p className={styles.error} role="alert">{error}</p>}

      {showSuspiciousBanner && (
        <Alert tone="warning" role="status" data-testid="account-activity-suspicious">
          <span>
            {t('account.activity.suspicious')}
          </span>
        </Alert>
      )}

      {loading ? (
        <SkeletonRows count={6} rowHeight={32} ariaLabel={t('account.activity.loading')} />
      ) : events.length === 0 ? (
        <EmptyState
          variant="centered"
          icon={<LockSolidIcon size={28} />}
          title={t('account.activity.emptyTitle')}
          description={t('account.activity.emptyDescription')}
        />
      ) : (
        <DataTable className={cn(auditTable.table, styles.recordTable)} aria-label={t('account.activity.tableLabel')} density="compact">
          <DataTableHead>
            <DataTableRow>
              <DataTableHeader scope="col">{t('account.activity.colWhen')}</DataTableHeader>
              <DataTableHeader scope="col" className={styles.wideColumn}>{t('account.activity.colDevice')}</DataTableHeader>
              <DataTableHeader scope="col" className={styles.wideColumn}>{t('account.activity.colIp')}</DataTableHeader>
              <DataTableHeader scope="col">{t('account.activity.colOutcome')}</DataTableHeader>
            </DataTableRow>
          </DataTableHead>
          <DataTableBody>
            {events.map((event) => {
              const device = event.deviceLabel || t('common.unknownDevice')
              const ip = event.ipAddress ?? t('common.unknown')
              const resultLabel = t(RESULT_LABEL_KEYS[event.result])
              return (
                <DataTableRow key={event.id} aria-label={t('account.activity.rowLabel', { result: resultLabel })}>
                  <DataTableCell>
                    <time dateTime={event.attemptedAt} className={styles.secondaryText}>{format.date(event.attemptedAt)}</time>
                    <span className={styles.mobileMeta}>
                      {t('account.activity.metaLine', { device, ip })}
                    </span>
                  </DataTableCell>
                  <DataTableCell className={styles.wideColumn}>
                    <span className={styles.secondaryText}>{device}</span>
                  </DataTableCell>
                  <DataTableCell className={styles.wideColumn}>
                    <span className={styles.secondaryText}>{ip}</span>
                  </DataTableCell>
                  <DataTableCell>
                    <span className={styles.activityRow}>
                      <span className={`${styles.activityResult} ${resultClass(event.result)}`}>
                        {resultLabel}
                      </span>
                    </span>
                  </DataTableCell>
                </DataTableRow>
              )
            })}
          </DataTableBody>
        </DataTable>
      )}
    </WorkspaceSection>
  )
}
