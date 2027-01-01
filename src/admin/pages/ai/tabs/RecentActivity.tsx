import { useEffect, useState } from 'react'
import { GitBranchSolidIcon } from 'pixel-art-icons/icons/git-branch-solid'
import { apiRequest } from '@core/http'
import { ServiceActivitySchema, type ServiceAccount, type ServiceActivity } from '@core/serviceAccounts'
import { useFormat, useT, type TFunction } from '@admin/i18n'
import { useAsyncResource } from '@admin/lib/useAsyncResource'
import { Alert } from '@ui/components/Alert'
import { Button } from '@ui/components/Button'
import { Heading } from '@ui/components/Heading'
import { Text } from '@ui/components/Text'
import directory from '@admin/shared/Directory/Directory.module.css'
import styles from './ServiceAccounts.module.css'

type Format = ReturnType<typeof useFormat>

const DATE_TIME_OPTIONS: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
}

function relativeShort(epochMs: number, t: TFunction, format: Format): string {
  const ms = Date.now() - epochMs
  if (Number.isNaN(ms)) return format.date(epochMs)
  const minutes = Math.floor(ms / 60000)
  if (minutes < 1) return t('ai.cli.activity.relative.now')
  if (minutes < 60) return t('ai.cli.activity.relative.minutes', { count: minutes })
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t('ai.cli.activity.relative.hours', { count: hours })
  const days = Math.floor(hours / 24)
  if (days < 7) return t('ai.cli.activity.relative.days', { count: days })
  return format.date(epochMs)
}

function summarize(events: ServiceActivity[]) {
  const rows: { event: ServiceActivity; count: number }[] = []
  for (const event of events) {
    const last = rows.at(-1)
    if (last && !event.expiresAt && last.event.title === event.title && last.event.scope === event.scope && last.event.status === event.status) {
      last.count++
    } else {
      rows.push({ event, count: 1 })
    }
  }
  return rows.slice(0, 3)
}

export function RecentActivity({ account, refreshStatus }: { account: ServiceAccount; refreshStatus: () => void }) {
  const t = useT()
  const format = useFormat()
  const [expanded, setExpanded] = useState(false)
  const active = !account.revoked && !account.expired
  const { data, error, refresh, loading } = useAsyncResource(signal =>
    apiRequest('/admin/api/cms/service-accounts/' + account.id + '/activity', { schema: ServiceActivitySchema, signal }), [account.id, active], {
    fallbackError: t('ai.cli.activity.loadError'),
  })
  useEffect(() => {
    if (account.revoked || loading) return
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        refreshStatus()
        refresh()
      }
    }, 4000)
    return () => window.clearInterval(timer)
  }, [account.revoked, loading, refresh, refreshStatus])
  const events = data?.events ?? []
  const rows = expanded ? events.map(event => ({ event, count: 1 })) : summarize(events)
  const sharedScope = rows[0]?.event.scope
  const showSharedScope = !expanded && sharedScope && rows.every(row => row.event.scope === sharedScope)
  return <section className={directory.section} aria-label={t('ai.cli.activity.label')}>
    <div className={styles.activityHeader}>
      <Heading level={4}>{t('ai.cli.activity.label')}</Heading>
      {events.length > rows.length || expanded ? (
        <Button variant="ghost" size="xs" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? t('ai.cli.activity.showLess') : t('ai.cli.activity.viewAll', { count: format.number(events.length) })}
        </Button>
      ) : null}
    </div>
    {error && <Alert tone="danger">{error}</Alert>}
    {rows.length ? <ol className={styles.activity}>{rows.map(({ event, count }) => {
      const date = new Date(event.at)
      const failed = event.status !== null && event.status >= 400
      return <li key={event.id}>
        <div className={styles.activityTitle}>
          <span>{event.title}</span>
          {count > 1 && <small aria-label={t('ai.cli.activity.consecutive', { count })}>×{count}</small>}
          {failed && <small className={styles.activityError}>HTTP {event.status}</small>}
        </div>
        <time dateTime={event.at} title={format.date(date, DATE_TIME_OPTIONS)}>{relativeShort(date.getTime(), t, format)}</time>
        {event.expiresAt && <small className={styles.activityScope}>
          {t('ai.cli.activity.until', { date: format.date(new Date(event.expiresAt), DATE_TIME_OPTIONS) })}
        </small>}
        {event.scope && !showSharedScope && <small className={styles.activityScope}>
          <GitBranchSolidIcon size={12} aria-label={t('ai.cli.activity.branch')} />{event.scope}
        </small>}
      </li>
    })}</ol> : !error && <Text size="sm" variant="muted">{data ? t('ai.cli.activity.empty') : t('ai.cli.activity.loading')}</Text>}
    {showSharedScope && <small className={styles.activityScope}>
      <GitBranchSolidIcon size={12} aria-label={t('ai.cli.activity.branch')} />{sharedScope}
    </small>}
  </section>
}
