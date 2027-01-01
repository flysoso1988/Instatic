/**
 * Account → Active devices tab.
 *
 * Lists every live session the current user has across browsers and devices,
 * pinning the *current* one to the top with a "This device" badge. Each
 * other row exposes a "Sign out" action that calls
 * `DELETE /admin/api/cms/auth/sessions/:id`. A "Sign out everywhere else"
 * action in the section header revokes every non-current session in one go.
 *
 * Mutable live state — this is the "kick a device out" surface. Past sign-in
 * activity (including failures and lockouts) lives in the Sign-in history
 * tab and is intentionally append-only there.
 *
 * The current session's row is intentionally non-revocable from this UI —
 * users should use the toolbar avatar's "Sign out" item to drop the cookie
 * along with the row. Calling `DELETE` against the current session id would
 * succeed on the server (well, it would 400 — see `auth.ts`) but leaves the
 * cookie around, so we don't even surface the affordance.
 *
 * Step-up auth (C.3) is intentionally not gating these actions yet. When it
 * lands, the call paths in this file will route through the step-up dialog
 * if the current session has no fresh re-auth window.
 */
import { useState } from 'react'
import { useAsyncResource } from '@admin/lib/useAsyncResource'
import { Button } from '@ui/components/Button'
import { SkeletonRows } from '@ui/components/Skeleton'
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeader,
  DataTableRow,
} from '@ui/components/DataTable'
import {
  listCmsSessions,
  logoutAllOtherCmsSessions,
  revokeCmsSession,
  type CmsSession,
} from '@core/persistence'
import { StepUpCancelledMessage, useStepUp } from '@admin/shared/StepUp'
import { cn } from '@ui/cn'
import auditTable from '@admin/shared/AuditTable/AuditTable.module.css'
import { WorkspaceSection } from '@admin/shared/SettingsWorkspace/WorkspaceSection'
import styles from '../AccountPage.module.css'
import { getErrorMessage } from '@core/utils/errorMessage'
import { EmptyState } from '@ui/components/EmptyState'
import { MonitorSolidIcon } from 'pixel-art-icons/icons/monitor-solid'
import { t as translateNow, useFormat, useT } from '@admin/i18n'

type TranslateFn = ReturnType<typeof useT>
type FormatFn = ReturnType<typeof useFormat>

function formatLastSeen(value: string, t: TranslateFn, format: FormatFn): string {
  const ms = Date.now() - new Date(value).getTime()
  if (Number.isNaN(ms) || ms < 0) return format.date(value)
  const minutes = Math.floor(ms / 60_000)
  if (minutes < 1) return t('account.sessions.justNow')
  if (minutes < 60) return t('account.sessions.minutesAgo', { count: minutes })
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t('account.sessions.hoursAgo', { count: hours })
  const days = Math.floor(hours / 24)
  if (days < 30) return t('account.sessions.daysAgo', { count: days })
  return format.date(value)
}

async function revokeSessionHelper(
  session: CmsSession,
  runStepUp: <T>(fn: () => Promise<T>) => Promise<T>,
  setBusy: (v: string | null) => void,
  setActionError: (v: string | null) => void,
  setStatus: (v: string | null) => void,
  refresh: () => void,
): Promise<void> {
  try {
    await runStepUp(() => revokeCmsSession(session.id))
    setStatus(translateNow('account.sessions.signedOutDevice', { device: session.deviceLabel || translateNow('account.sessions.deviceFallback') }))
    refresh()
  } catch (err) {
    if (err instanceof Error && err.message === StepUpCancelledMessage) return
    setActionError(getErrorMessage(err, translateNow('account.sessions.couldNotSignOutDevice')))
  } finally {
    setBusy(null)
  }
}

async function revokeAllOthersHelper(
  runStepUp: <T>(fn: () => Promise<T>) => Promise<T>,
  setBusy: (v: string | null) => void,
  setActionError: (v: string | null) => void,
  setStatus: (v: string | null) => void,
  refresh: () => void,
): Promise<void> {
  try {
    const revokedCount = await runStepUp(() => logoutAllOtherCmsSessions())
    setStatus(
      revokedCount === 0
        ? translateNow('account.sessions.noOtherDevices')
        : translateNow('account.sessions.signedOutOthers', { count: revokedCount }),
    )
    refresh()
  } catch (err) {
    if (err instanceof Error && err.message === StepUpCancelledMessage) return
    setActionError(getErrorMessage(err, translateNow('account.sessions.couldNotSignOutOthers')))
  } finally {
    setBusy(null)
  }
}

export function SessionsTab() {
  const t = useT()
  const format = useFormat()
  const { runStepUp } = useStepUp()
  const {
    data,
    loading,
    error: loadError,
    refresh,
  } = useAsyncResource(() => listCmsSessions(), [], { fallbackError: t('account.sessions.loadFailed') })
  const sessions: CmsSession[] = data ?? []
  const [busy, setBusy] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  // Errors from revoke actions live alongside the load error from the
  // resource; the view shows whichever is present.
  const [actionError, setActionError] = useState<string | null>(null)
  const error = loadError ?? actionError

  async function handleRevoke(session: CmsSession): Promise<void> {
    if (busy) return
    setBusy(session.id)
    setActionError(null)
    setStatus(null)
    // The user cancelling the step-up dialog is a silent dismiss — handled inside the helper.
    await revokeSessionHelper(session, runStepUp, setBusy, setActionError, setStatus, refresh)
  }

  async function handleRevokeAllOthers(): Promise<void> {
    if (busy) return
    setBusy('all')
    setActionError(null)
    setStatus(null)
    await revokeAllOthersHelper(runStepUp, setBusy, setActionError, setStatus, refresh)
  }

  const otherCount = sessions.filter((s) => !s.isCurrent).length

  return (
    <WorkspaceSection title={t('account.sessions.title')} actions={
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={busy !== null || otherCount === 0}
        onClick={() => void handleRevokeAllOthers()}
        data-testid="account-sessions-sign-out-others"
      >
        <span>{busy === 'all' ? t('account.sessions.signingOut') : t('account.sessions.signOutOthers')}</span>
      </Button>
    }>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {status && <p className={styles.cardStatus} role="status">{status}</p>}

      {loading ? (
        <SkeletonRows count={4} rowHeight={36} ariaLabel={t('account.sessions.loading')} />
      ) : sessions.length === 0 ? (
        // The current session is always present, so this branch is only
        // reached on transient empty responses (e.g. the list raced with a
        // global revoke). Render an honest empty state rather than a fake
        // "this device" placeholder.
        <EmptyState
          variant="centered"
          icon={<MonitorSolidIcon size={28} />}
          title={t('account.sessions.emptyTitle')}
          description={t('account.sessions.emptyDescription')}
        />
      ) : (
        <DataTable className={cn(auditTable.table, styles.recordTable)} aria-label={t('account.sessions.tableLabel')} density="compact">
          <DataTableHead>
            <DataTableRow>
              <DataTableHeader scope="col">{t('account.sessions.colDevice')}</DataTableHeader>
              <DataTableHeader scope="col" className={styles.wideColumn}>{t('account.sessions.colIp')}</DataTableHeader>
              <DataTableHeader scope="col" className={styles.wideColumn}>{t('account.sessions.colLastActive')}</DataTableHeader>
              <DataTableHeader scope="col" className={styles.actionsHeader}>{t('account.sessions.colActions')}</DataTableHeader>
            </DataTableRow>
          </DataTableHead>
          <DataTableBody>
            {sessions.map((session) => {
              const labelText = session.deviceLabel || t('common.unknownDevice')
              const ip = session.ipAddress ?? t('common.unknown')
              const lastActive = session.isCurrent ? t('account.sessions.thisDevice') : formatLastSeen(session.lastSeenAt, t, format)
              return (
                <DataTableRow key={session.id} aria-label={t('account.sessions.sessionLabel', { label: labelText })}>
                  <DataTableCell>
                    <div className={styles.deviceLabel}>
                      <strong>{labelText}</strong>
                      <span>{t('account.sessions.signedInAt', { date: format.date(session.createdAt) })}</span>
                      <span className={styles.mobileMeta}>{t('account.sessions.ipLabel', { ip })}</span>
                      {!session.isCurrent && <span className={styles.mobileMeta}>{t('account.sessions.lastActiveLabel', { value: lastActive })}</span>}
                    </div>
                  </DataTableCell>
                  <DataTableCell className={styles.wideColumn}>
                    <span className={styles.secondaryText}>{ip}</span>
                  </DataTableCell>
                  <DataTableCell className={styles.wideColumn}>
                    <span className={styles.secondaryText}>
                      {lastActive}
                    </span>
                  </DataTableCell>
                  <DataTableCell className={styles.actionsCell}>
                    {session.isCurrent ? (
                      <span className={styles.badgeMuted}>{t('account.sessions.current')}</span>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        disabled={busy !== null}
                        onClick={() => void handleRevoke(session)}
                        data-testid={`account-sessions-sign-out-${session.id}`}
                      >
                        <span>{busy === session.id ? t('account.sessions.signingOut') : t('account.sessions.signOut')}</span>
                      </Button>
                    )}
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
