/**
 * Activity widget — recent edits, publishes, plugin lifecycle, and
 * user/role changes pulled from `audit_events`. Reads from
 * `useRecentActivityStats()`, its own dashboard endpoint, so slower
 * audit projections do not block the other widgets from rendering.
 *
 * Login/logout events are intentionally excluded server-side — those
 * belong in Account → Sign-in history. The widget is about
 * *operational* changes to the site.
 */
import { DashboardSolidIcon } from 'pixel-art-icons/icons/dashboard-solid'
import { SettingsCogSolidIcon } from 'pixel-art-icons/icons/settings-cog-solid'
import type { ReactNode } from 'react'
import type { DashboardWidgetRendererProps } from '@core/dashboard'
import { UserAvatar } from '@admin/shared/UserAvatar'
import { Widget } from '@ui/components/Widget'
import {
  useRecentActivityStats,
  type DashboardActivityEntry,
} from '../hooks/useDashboardStats'
import { WidgetLoadError, WidgetRetry } from './WidgetLoadError'
import styles from './widgets.module.css'
import { userDisplayLabel } from '@core/users/displayName'
import { useFormat, useT, type TFunction, type TranslationKey } from '@admin/i18n'

/**
 * Diameter of the actor avatar in the feed row. Picked to fit the
 * existing 22px-tall row chrome without changing line-height. The
 * `<UserAvatar>` primitive double-scales the requested size for the
 * Gravatar URL, so a 22px CSS avatar fetches a 44px image — crisp on
 * retina.
 */
const AVATAR_SIZE = 22

/**
 * Pick the verb that fronts each row body. The server has already
 * resolved the target into `targetCode` / `targetText`; this only
 * picks the right English verb for the action.
 *
 * Unknown / future actions fall through to a humanised version of
 * the action string itself ("plugin.foobar" → "plugin foobar") so a
 * newly-added audit event still renders something useful before the
 * widget is updated.
 */
function actionVerbKey(action: string): TranslationKey | null {
  switch (action) {
    case 'data.row.create':
      return 'dashboard.widgets.activity.verbs.created'
    case 'data.row.update':
      return 'dashboard.widgets.activity.verbs.edited'
    case 'data.row.delete':
      return 'dashboard.widgets.activity.verbs.deleted'
    case 'data.row.publish':
      return 'dashboard.widgets.activity.verbs.published'
    case 'data.row.schedule':
      return 'dashboard.widgets.activity.verbs.scheduled'
    case 'data.row.schedule.cancel':
      return 'dashboard.widgets.activity.verbs.unscheduled'
    case 'data.row.status':
      return 'dashboard.widgets.activity.verbs.changedStatusOf'
    case 'data.row.publishedAt':
      return 'dashboard.widgets.activity.verbs.changedPublishDateOf'
    case 'data.row.move':
      return 'dashboard.widgets.activity.verbs.moved'
    case 'data.author.assign':
      return 'dashboard.widgets.activity.verbs.reassignedAuthorOf'
    case 'data.table.create':
      return 'dashboard.widgets.activity.verbs.createdCollection'
    case 'data.table.update':
      return 'dashboard.widgets.activity.verbs.editedCollection'
    case 'data.table.delete':
      return 'dashboard.widgets.activity.verbs.deletedCollection'
    case 'publish':
      return 'dashboard.widgets.activity.verbs.publishedSite'
    case 'plugin.install':
      return 'dashboard.widgets.activity.verbs.installedPlugin'
    case 'plugin.update':
      return 'dashboard.widgets.activity.verbs.updatedPlugin'
    case 'plugin.enable':
      return 'dashboard.widgets.activity.verbs.enabledPlugin'
    case 'plugin.disable':
      return 'dashboard.widgets.activity.verbs.disabledPlugin'
    case 'plugin.delete':
      return 'dashboard.widgets.activity.verbs.removedPlugin'
    case 'plugin.pack.install':
      return 'dashboard.widgets.activity.verbs.installedPluginPack'
    case 'plugin.settings.update':
      return 'dashboard.widgets.activity.verbs.updatedSettingsFor'
    case 'mail.connector.create':
      return 'dashboard.widgets.activity.verbs.addedMailConnector'
    case 'mail.connector.delete':
      return 'dashboard.widgets.activity.verbs.removedMailConnector'
    case 'mail.connector.secret':
      return 'dashboard.widgets.activity.verbs.replacedMailConnectorSecret'
    case 'mail.defaults.update':
      return 'dashboard.widgets.activity.verbs.updatedMailDefaults'
    case 'mail.template.update':
      return 'dashboard.widgets.activity.verbs.editedMailTemplate'
    case 'mail.template.reset':
      return 'dashboard.widgets.activity.verbs.resetMailTemplate'
    case 'member.app.create':
      return 'dashboard.widgets.activity.verbs.addedMemberApp'
    case 'member.app.delete':
      return 'dashboard.widgets.activity.verbs.removedMemberApp'
    case 'user.invite':
      return 'dashboard.widgets.activity.verbs.invitedUser'
    case 'user.invite.accept':
      return 'dashboard.widgets.activity.verbs.acceptedInvitation'
    case 'user.create':
      return 'dashboard.widgets.activity.verbs.addedUser'
    case 'user.update':
      return 'dashboard.widgets.activity.verbs.updatedUser'
    case 'user.delete':
      return 'dashboard.widgets.activity.verbs.removedUser'
    case 'user.suspend':
      return 'dashboard.widgets.activity.verbs.suspendedUser'
    case 'password.change':
      return 'dashboard.widgets.activity.verbs.changedPasswordFor'
    case 'role.create':
      return 'dashboard.widgets.activity.verbs.createdRole'
    case 'role.update':
      return 'dashboard.widgets.activity.verbs.updatedRole'
    case 'role.delete':
      return 'dashboard.widgets.activity.verbs.removedRole'
    case 'role.assign':
      return 'dashboard.widgets.activity.verbs.assignedRole'
    default:
      return null
  }
}

function actionVerb(action: string, t: TFunction): string {
  const key = actionVerbKey(action)
  return key ? t(key) : action.replace(/[._]/g, ' ')
}

function renderBody(entry: DashboardActivityEntry, t: TFunction): ReactNode {
  const verb = actionVerb(entry.action, t)
  if (entry.targetCode) {
    return (
      <>
        {verb} <code>{entry.targetCode}</code>
      </>
    )
  }
  if (entry.targetText) {
    return (
      <>
        {verb} <em>{entry.targetText}</em>
      </>
    )
  }
  return verb
}

/**
 * Short relative-time label sized for the widget's narrow column.
 *
 *   < 1m         → "now"
 *   < 60m        → "<n>m"
 *   < 24h        → "<n>h"
 *   < 7d         → "<n>d"
 *   < 30d        → "yest." / "<n>d"
 *   anything else → coarse "MMM D" date
 *
 * Strictly past-only — `audit_events` are stamped at write time, so
 * a future timestamp would mean clock skew; in that case we just
 * render "now" rather than a misleading "in 3h".
 */
function formatRelative(iso: string, t: TFunction, format: ReturnType<typeof useFormat>): string {
  const ts = Date.parse(iso)
  if (Number.isNaN(ts)) return ''
  const deltaMs = Date.now() - ts
  if (deltaMs < 0) return t('dashboard.widgets.activity.now')

  const min = deltaMs / 60_000
  if (min < 1) return t('dashboard.widgets.activity.now')
  if (min < 60) return t('dashboard.widgets.activity.minutesAgo', { count: Math.round(min) })

  const hr = min / 60
  if (hr < 24) return t('dashboard.widgets.activity.hoursAgo', { count: Math.round(hr) })

  const day = hr / 24
  if (day < 2) return t('dashboard.widgets.activity.yesterday')
  if (day < 30) return t('dashboard.widgets.activity.daysAgo', { count: Math.round(day) })

  return format.date(ts, { month: 'short', day: 'numeric' })
}

export function ActivityWidget({ span, editing }: DashboardWidgetRendererProps) {
  const t = useT()
  const format = useFormat()
  const { data: stats, loading: isLoading, error, refresh } = useRecentActivityStats()
  const rows = stats?.rows ?? []
  const isEmpty = stats !== null && rows.length === 0

  return (
    <Widget
      widgetId="activity"
      title={t('dashboard.widgets.heading.activity')}
      icon={DashboardSolidIcon}
      tint="peach"
      span={span}
      editing={editing}
      loading={isLoading}
      action={<WidgetRetry error={error} editing={editing} onRetry={refresh} />}
    >
      <WidgetLoadError message={error} />
      <div className={styles.feed}>
        {isEmpty && (
          <p className={styles.widgetHint}>
            {t('dashboard.widgets.activity.empty')}
          </p>
        )}
        {rows.map((r) => (
          <div key={r.id} className={styles.feedRow}>
            {r.actor ? (
              <UserAvatar
                user={r.actor}
                size={AVATAR_SIZE}
                alt={t('dashboard.widgets.activity.avatarAlt', { name: userDisplayLabel(r.actor) })}
              />
            ) : (
              <span className={styles.feedSystemAvatar} title={t('dashboard.widgets.activity.system')} aria-hidden="true">
                <SettingsCogSolidIcon size={12} />
              </span>
            )}
            <span className={styles.feedBody}>{renderBody(r, t)}</span>
            <span className={styles.feedTime}>{formatRelative(r.createdAt, t, format)}</span>
          </div>
        ))}
      </div>
    </Widget>
  )
}
