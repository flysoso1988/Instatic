/**
 * Plugin schedules dialog — shows every scheduled job a plugin has
 * registered, plus recent run history, plus per-schedule controls
 * (Run now / Pause / Resume).
 *
 * Flow:
 *   1. Open dialog → fetch `GET /admin/api/cms/plugins/:id/schedules`
 *   2. User clicks an action button → wrapped in `runStepUp` so the
 *      server-side step-up requirement (set on run-now / pause / resume
 *      in `server/handlers/cms/plugins/index.ts:requiresStepUp`) becomes
 *      a password-confirm prompt instead of a raw 401.
 *   3. After any mutation, the schedule list is re-fetched so the row
 *      shows the new state immediately.
 *
 * Built on the shared `<Dialog/>` primitive; uses `pluginAdminUi.*`
 * primitives for visual consistency with the other plugin dialogs.
 */
import { useState } from 'react'
import { useT, useFormat, t as translateNow, type TFunction, type TranslationKey } from '@admin/i18n'
import { useAsyncResource } from '@admin/lib/useAsyncResource'
import { Button } from '@ui/components/Button'
import { Dialog } from '@ui/components/Dialog'
import {
  listCmsPluginSchedules,
  pauseCmsPluginSchedule,
  resumeCmsPluginSchedule,
  runCmsPluginScheduleNow,
  type CmsPluginScheduleRunSummary,
  type CmsPluginScheduleSummary,
} from '@core/persistence'
import { StepUpCancelledMessage, useStepUp } from '@admin/shared/StepUp'
import { pluginAdminUi } from '../PluginAdminUi'
import styles from './PluginSchedulesDialog.module.css'
import { getErrorMessage } from '@core/utils/errorMessage'

// ---------------------------------------------------------------------------
// Module-level helper — extracted so the React Compiler can auto-memoize the
// component body (try/catch in async causes compiler bailout when nested inside
// a component function).
// ---------------------------------------------------------------------------

async function runScheduleAction<T>(
  scheduleId: string,
  action: () => Promise<T>,
  runStepUp: (action: () => Promise<T>) => Promise<T>,
  setBusyScheduleId: (id: string | null) => void,
  setActionError: (err: string | null) => void,
  refresh: () => void,
): Promise<void> {
  setBusyScheduleId(scheduleId)
  setActionError(null)
  try {
    await runStepUp(action)
    refresh()
  } catch (err) {
    if (err instanceof Error && err.message === StepUpCancelledMessage) return
    setActionError(getErrorMessage(err, translateNow('plugins.schedules.errors.actionFailed')))
  } finally {
    setBusyScheduleId(null)
  }
}

interface PluginSchedulesDialogProps {
  pluginId: string
  pluginName: string
  canManageLifecycle: boolean
  onClose: () => void
}

export function PluginSchedulesDialog({
  pluginId,
  pluginName,
  canManageLifecycle,
  onClose,
}: PluginSchedulesDialogProps) {
  const t = useT()
  const { runStepUp } = useStepUp()
  const {
    data,
    loading,
    error: loadError,
    refresh,
  } = useAsyncResource(() => listCmsPluginSchedules(pluginId), [pluginId], {
    fallbackError: t('plugins.schedules.errors.loadFailed'),
  })
  const [busyScheduleId, setBusyScheduleId] = useState<string | null>(null)
  // Errors from Run-now / Pause / Resume actions live alongside the load
  // error from the resource; the view shows whichever is present.
  const [actionError, setActionError] = useState<string | null>(null)
  const error = loadError ?? actionError

  async function withStepUp<T>(scheduleId: string, action: () => Promise<T>): Promise<void> {
    await runScheduleAction(scheduleId, action, runStepUp, setBusyScheduleId, setActionError, refresh)
  }

  return (
    <Dialog
      open
      onClose={onClose}
      eyebrow={t('plugins.schedules.eyebrow')}
      title={pluginName}
      size="lg"
      loading={loading}
    >
      {error && (
        <pluginAdminUi.Alert tone="danger" title={t('plugins.schedules.loadErrorTitle')}>
          {error}
        </pluginAdminUi.Alert>
      )}

      {!loading && data && data.schedules.length === 0 && (
        <pluginAdminUi.EmptyState
          title={t('plugins.schedules.emptyTitle')}
          body={t('plugins.schedules.emptyBody')}
        />
      )}

      {!loading && data && data.schedules.length > 0 && (
        <pluginAdminUi.Stack gap={12}>
          {data.schedules.map((sched) => (
            <ScheduleRow
              key={sched.scheduleId}
              schedule={sched}
              recent={data.recent[sched.scheduleId] ?? []}
              busy={busyScheduleId === sched.scheduleId}
              canManageLifecycle={canManageLifecycle}
              onRunNow={() =>
                withStepUp(sched.scheduleId, () =>
                  runCmsPluginScheduleNow(pluginId, sched.scheduleId),
                )
              }
              onPause={() =>
                withStepUp(sched.scheduleId, () => pauseCmsPluginSchedule(pluginId, sched.scheduleId))
              }
              onResume={() =>
                withStepUp(sched.scheduleId, () => resumeCmsPluginSchedule(pluginId, sched.scheduleId))
              }
            />
          ))}
        </pluginAdminUi.Stack>
      )}
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// One schedule row
// ---------------------------------------------------------------------------

interface ScheduleRowProps {
  schedule: CmsPluginScheduleSummary
  recent: CmsPluginScheduleRunSummary[]
  busy: boolean
  canManageLifecycle: boolean
  onRunNow: () => void
  onPause: () => void
  onResume: () => void
}

function ScheduleRow({
  schedule,
  recent,
  busy,
  canManageLifecycle,
  onRunNow,
  onPause,
  onResume,
}: ScheduleRowProps) {
  const t = useT()
  const format = useFormat()
  return (
    <div className={styles.scheduleRow}>
      <div className={styles.scheduleHeader}>
        <h4 className={styles.scheduleTitle}>{schedule.scheduleId}</h4>
        <StatusBadge schedule={schedule} />
      </div>

      <dl className={styles.scheduleMeta}>
        <dt>{t('plugins.schedules.cadenceLabel')}</dt>
        <dd>{cadenceLabel(schedule.cadence, t)}</dd>
        <dt>{t('plugins.schedules.lastRun')}</dt>
        <dd>{schedule.lastRunAt ? formatDateTime(schedule.lastRunAt, format) : '—'}</dd>
        <dt>{t('plugins.schedules.nextRun')}</dt>
        <dd>
          {!schedule.enabled
            ? t('plugins.schedules.nextCancelled')
            : schedule.paused
              ? t('plugins.schedules.nextPaused')
              : formatDateTime(schedule.nextRunAt, format)}
        </dd>
        {schedule.consecutiveFailures > 0 && (
          <>
            <dt>{t('plugins.schedules.failures')}</dt>
            <dd>{t('plugins.schedules.failuresInRow', { count: schedule.consecutiveFailures })}</dd>
          </>
        )}
      </dl>

      {schedule.lastError && <p className={styles.errorLine}>{schedule.lastError}</p>}

      {/* A cancelled schedule (enabled=false) has no live registration — the
          plugin owns that state, so the admin gets no controls for it. */}
      {canManageLifecycle && schedule.enabled && (
        <div className={styles.scheduleActions}>
          <Button
            variant="secondary"
            size="sm"
            type="button"
            onClick={onRunNow}
            disabled={busy}
          >
            {busy ? t('plugins.schedules.working') : t('plugins.schedules.runNow')}
          </Button>
          {schedule.paused ? (
            <Button variant="secondary" size="sm" type="button" onClick={onResume} disabled={busy}>
              {t('plugins.schedules.resume')}
            </Button>
          ) : (
            <Button variant="secondary" size="sm" type="button" onClick={onPause} disabled={busy}>
              {t('plugins.schedules.pause')}
            </Button>
          )}
        </div>
      )}

      {recent.length > 0 && (
        <>
          <h5 className={styles.recentRunsHeading}>{t('plugins.schedules.recentRuns')}</h5>
          <ul className={styles.recentRuns}>
            {recent.slice(0, 5).map((run) => (
              <li key={run.id} data-status={run.status}>
                <span>{formatDateTime(run.startedAt, format)}</span>
                <span>{run.error ?? t(formatStatus(run.status))}</span>
                <span>{run.durationMs != null ? `${run.durationMs}ms` : '—'}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

function StatusBadge({ schedule }: { schedule: CmsPluginScheduleSummary }) {
  const t = useT()
  if (!schedule.enabled) {
    return <span className={`${styles.statusBadge} ${styles.statusPaused}`}>{t('plugins.schedules.status.cancelled')}</span>
  }
  if (schedule.paused) {
    return <span className={`${styles.statusBadge} ${styles.statusPaused}`}>{t('plugins.schedules.status.paused')}</span>
  }
  switch (schedule.lastStatus) {
    case 'ok':
      return <span className={`${styles.statusBadge} ${styles.statusOk}`}>{t('plugins.schedules.status.healthy')}</span>
    case 'error':
      return <span className={`${styles.statusBadge} ${styles.statusError}`}>{t('plugins.schedules.status.error')}</span>
    case 'timeout':
      return <span className={`${styles.statusBadge} ${styles.statusTimeout}`}>{t('plugins.schedules.status.timeout')}</span>
    default:
      return <span className={`${styles.statusBadge} ${styles.statusNever}`}>{t('plugins.schedules.status.pending')}</span>
  }
}

// ---------------------------------------------------------------------------
// Formatters
// ---------------------------------------------------------------------------

type FormatFn = ReturnType<typeof useFormat>

function formatStatus(status: string): TranslationKey {
  if (status === 'ok') return 'plugins.schedules.runStatus.completed'
  if (status === 'error') return 'plugins.schedules.runStatus.failed'
  if (status === 'timeout') return 'plugins.schedules.runStatus.timedOut'
  return 'plugins.schedules.runStatus.pending'
}

function formatDateTime(iso: string, format: FormatFn): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return format.date(iso, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Render a cadence shape as a human-readable string. Mirrors the SDK
 * `PluginScheduleCadence` union — kept on the client so we don't make
 * a server round-trip just to format a label.
 */
function cadenceLabel(cadence: unknown, t: TFunction): string {
  if (!cadence || typeof cadence !== 'object') return t('plugins.schedules.cadence.unknown')
  const c = cadence as Record<string, unknown>
  switch (c.interval) {
    case 'hourly':
      return t('plugins.schedules.cadence.hourly')
    case 'daily':
      return t('plugins.schedules.cadence.daily', { at: String(c.at) })
    case 'weekly':
      return t('plugins.schedules.cadence.weekly', { day: String(c.day), at: String(c.at) })
    case 'monthly':
      return t('plugins.schedules.cadence.monthly', {
        day: String(c.dayOfMonth),
        at: String(c.at),
      })
    case 'every': {
      const parsed = Number(c.minutes)
      return t('plugins.schedules.cadence.every', {
        count: Number.isFinite(parsed) ? parsed : 0,
      })
    }
    default:
      return t('plugins.schedules.cadence.unknown')
  }
}
