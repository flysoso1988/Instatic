/**
 * Activity: what happened to every email the site tried to send.
 *
 * The directory opens a delivery inspector on selection. The optional overview
 * shows the period's numbers and volume chart.
 * The numbers describe the whole period; the filters only narrow the list.
 */
import { Alert } from '@ui/components/Alert'
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { useAsyncResource } from '@admin/lib/useAsyncResource'
import { WorkspaceSection } from '@admin/shared/SettingsWorkspace/WorkspaceSection'
import ws from '@admin/shared/SettingsWorkspace/SettingsWorkspace.module.css'
import { Button } from '@ui/components/Button'
import { EmptyState } from '@ui/components/EmptyState'
import { SegmentedControl } from '@ui/components/SegmentedControl'
import { DataTable, DataTableHead, DataTableHeader, DataTableRow, DataTableCell, DataTableBody } from '@ui/components/DataTable'
import { DirectoryInspector } from '@admin/shared/Directory/DirectoryInspector'
import directory from '@admin/shared/Directory/Directory.module.css'
import { ChartSolidIcon } from 'pixel-art-icons/icons/chart-solid'
import { SearchBar } from '@ui/components/SearchBar'
import { Select } from '@ui/components/Select'
import { pushToast } from '@ui/components/Toast'
import { ReloadIcon } from 'pixel-art-icons/icons/reload'
import { t as translateNow, useFormat, useT, type TFunction, type TranslationKey } from '@admin/i18n'
import type {
  MailActivityEntry,
  MailActivityPeriod,
  MailActivityResponse,
  MailActivityStatus,
} from '@core/mail'
import { getCmsMailActivity, type CmsMailActivityQuery } from '@core/persistence'
import { getErrorMessage } from '@core/utils/errorMessage'
import ld from '@admin/shared/ListDetail/ListDetail.module.css'
import styles from './ActivityTab.module.css'
import { MailSolidIcon } from 'pixel-art-icons/icons/mail-solid'

type StatusFilter = 'all' | MailActivityStatus

type Format = ReturnType<typeof useFormat>

const PERIOD_OPTIONS: ReadonlyArray<{ value: MailActivityPeriod; labelKey: TranslationKey }> = [
  { value: '24h', labelKey: 'email.activity.period.h24' },
  { value: '7d', labelKey: 'email.activity.period.d7' },
  { value: '30d', labelKey: 'email.activity.period.d30' },
  { value: 'all', labelKey: 'email.activity.period.all' },
]

const PERIOD_PHRASE_KEYS: Record<MailActivityPeriod, TranslationKey> = {
  '24h': 'email.activity.phrase.h24',
  '7d': 'email.activity.phrase.d7',
  '30d': 'email.activity.phrase.d30',
  all: 'email.activity.phrase.all',
}

const PERIOD_EMPTY_KEYS: Record<MailActivityPeriod, TranslationKey> = {
  '24h': 'email.activity.empty.h24',
  '7d': 'email.activity.empty.d7',
  '30d': 'email.activity.empty.d30',
  all: 'email.activity.empty.all',
}

const STATUS_LABEL_KEYS: Record<MailActivityStatus, TranslationKey> = {
  queued: 'email.activity.status.queued',
  sent: 'email.activity.status.sent',
  failed: 'email.activity.status.failed',
  captured: 'email.activity.status.captured',
}

const STATUS_TONE: Record<Exclude<MailActivityStatus, 'queued'>, 'success' | 'danger' | 'warning'> = {
  sent: 'success',
  failed: 'danger',
  captured: 'warning',
}

type Progress = Pick<MailActivityEntry, 'status' | 'attempts' | 'error'>

/** A waiting email is neutral until something has gone wrong; then it is a warning. */
function toneOf(entry: Progress): 'success' | 'danger' | 'warning' | undefined {
  if (entry.status === 'queued') return entry.error !== null ? 'warning' : undefined
  return STATUS_TONE[entry.status]
}

/**
 * A waiting email with an error and a counted attempt is being retried. With
 * an error and no attempt counted, it is held: the connector refused the
 * account, which is not the email's failure.
 */
function statusLabelKey(entry: Progress): TranslationKey {
  if (entry.status !== 'queued' || entry.error === null) return STATUS_LABEL_KEYS[entry.status]
  return entry.attempts > 0 ? 'email.activity.status.retrying' : 'email.activity.status.held'
}

const STATUS_SHORT_KEYS: Record<MailActivityStatus, TranslationKey> = {
  queued: 'email.activity.statusShort.queued',
  sent: 'email.activity.statusShort.sent',
  failed: 'email.activity.statusShort.failed',
  captured: 'email.activity.statusShort.captured',
}

const ALL = ''
const SEARCH_DELAY_MS = 250

function formatFull(iso: string, format: Format): string {
  return format.date(iso, { dateStyle: 'long', timeStyle: 'medium' })
}

function formatDuration(ms: number, format: Format): string {
  return ms < 1000
    ? `${format.number(ms)} ms`
    : `${format.number(ms / 1000, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`
}

/** A chart bucket's start as a short label: an hour for `24h`, a day otherwise. */
function formatBucket(start: string, period: MailActivityPeriod, format: Format): string {
  if (period === '24h') return format.date(start, { hour: 'numeric', minute: '2-digit' })
  // A calendar day (`YYYY-MM-DD`): read it at noon so no zone shifts it to its neighbour.
  return format.date(`${start}T12:00:00`, { day: 'numeric', month: 'short' })
}

/** Terse age: "just now", "3h ago", then a date once older than a week. */
function relativeAgo(epochMs: number, t: TFunction, format: Format): string {
  const ms = Date.now() - epochMs
  if (Number.isNaN(ms)) return format.date(epochMs)
  const minutes = Math.floor(ms / 60000)
  if (minutes < 1) return t('email.activity.relative.justNow')
  if (minutes < 60) return t('email.activity.relative.minutesAgo', { count: minutes })
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t('email.activity.relative.hoursAgo', { count: hours })
  const days = Math.floor(hours / 24)
  if (days < 7) return t('email.activity.relative.daysAgo', { count: days })
  return format.date(epochMs)
}

export function ActivityTab({
  capturing,
  onOpenConnectors,
  onOpenTemplate,
}: {
  /** The site is capturing mail instead of sending it (a development server). */
  capturing: boolean
  onOpenConnectors: () => void
  onOpenTemplate: (key: string) => void
}) {
  const t = useT()
  const format = useFormat()
  const panelId = useId()
  const overviewId = useId()
  const selectedRow = useRef<HTMLButtonElement>(null)
  const [overviewOpen, setOverviewOpen] = useState(false)
  const [period, setPeriod] = useState<MailActivityPeriod>('30d')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [kind, setKind] = useState(ALL)
  const [connector, setConnector] = useState(ALL)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  // A refreshed first page can have a different cursor even with identical filters.
  const [more, setMore] = useState<{ firstPage: MailActivityResponse; entries: MailActivityEntry[]; nextCursor: string | null } | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput), SEARCH_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const query: CmsMailActivityQuery = {
    period,
    status: status === 'all' ? null : status,
    kind: kind === ALL ? null : kind,
    connector: connector === ALL ? null : connector,
    search,
  }
  const queryKey = JSON.stringify(query)
  const { data: result, loading, error, refresh } = useAsyncResource(
    async (signal) => ({ key: queryKey, period, firstPage: await getCmsMailActivity(query, signal) }),
    [queryKey],
    { fallbackError: t('email.activity.loadError') },
  )

  const data = result?.firstPage
  const extra = more?.firstPage === data ? more : null
  const entries = data ? [...data.entries, ...(extra?.entries ?? [])] : []
  const nextCursor = extra ? extra.nextCursor : (data?.nextCursor ?? null)
  const selected = entries.find((entry) => entry.id === selectedId) ?? null
  const filtered = status !== 'all' || kind !== ALL || connector !== ALL || search.trim() !== ''

  function clearFilters() {
    setStatus('all')
    setKind(ALL)
    setConnector(ALL)
    setSearchInput('')
    setSearch('')
  }

  function reload() {
    setMore(null)
    refresh()
  }

  async function showMore() {
    if (!nextCursor || !data || result.key !== queryKey || loading || loadingMore) return
    setLoadingMore(true)
    try {
      const next = await getCmsMailActivity({ ...query, before: nextCursor })
      setMore({ firstPage: data, entries: [...(extra?.entries ?? []), ...next.entries], nextCursor: next.nextCursor })
    } catch (err) {
      console.error('[ActivityTab] loading more activity failed:', err)
      pushToast({
        kind: 'error',
        title: translateNow('email.activity.moreFailed'),
        body: getErrorMessage(err, translateNow('email.activity.unknownError')),
      })
    } finally {
      setLoadingMore(false)
    }
  }

  const periodOptions = PERIOD_OPTIONS.map(({ value, labelKey }) => ({ value, label: t(labelKey) }))
  const totalCount = data ? Object.values(data.totals).reduce((sum, count) => sum + count, 0) : 0

  return (
    <WorkspaceSection title={t('email.activity.title')} actions={
        <div className={styles.headerActions}>
          <Select aria-label={t('email.activity.periodLabel')} fieldSize="sm" value={period} options={periodOptions}
            onChange={(event) => {
              const option = PERIOD_OPTIONS.find(({ value }) => value === event.currentTarget.value)
              if (option) setPeriod(option.value)
            }}
          />
          <Button variant="secondary" size="sm" aria-expanded={overviewOpen} aria-controls={overviewId}
            onClick={() => setOverviewOpen(!overviewOpen)}>
            <ChartSolidIcon size={14} aria-hidden="true" /> {t('email.activity.overview')}
          </Button>
          <Button variant="ghost" size="sm" onClick={reload} tooltip={t('email.activity.refresh')} aria-label={t('email.activity.refreshActivity')} iconOnly>
            <ReloadIcon size={14} aria-hidden="true" />
          </Button>
        </div>
    }>

      {error && <Alert tone="danger">{error}</Alert>}
      {loading && !data && <div className={ws.emptyState}>{t('common.loading')}</div>}

      {data && (
        <>
          <div id={overviewId} hidden={!overviewOpen}>
            <Summary data={data} period={result.period} capturing={capturing} onShowFailed={() => setStatus('failed')} onShowWaiting={() => setStatus('queued')} />
            <p className={styles.retention}>{t('email.activity.retention', { count: format.number(data.retention) })}</p>
          </div>
          <div className={directory.directory} data-split={Boolean(selected)}>
            <div className={directory.list}>
              <div className={directory.toolbar}>
                <SearchBar
                  className={directory.search}
                  value={searchInput}
                  onValueChange={setSearchInput}
                  onClear={() => setSearchInput('')}
                  placeholder={t('email.activity.search')}
                  aria-label={t('email.activity.search')}
                />
                <SegmentedControl<StatusFilter>
                  size="sm"
                  value={status}
                  options={[
                    { value: 'all', label: t('email.activity.filters.all', { count: format.number(totalCount) }) },
                    ...(data.totals.queued > 0 || status === 'queued'
                      ? [{ value: 'queued' as const, label: t('email.activity.filters.waiting', { count: format.number(data.totals.queued) }) }]
                      : []),
                    { value: 'sent', label: t('email.activity.filters.sent', { count: format.number(data.totals.sent) }) },
                    { value: 'failed', label: t('email.activity.filters.failed', { count: format.number(data.totals.failed) }) },
                    ...(data.totals.captured > 0 || status === 'captured'
                      ? [{ value: 'captured' as const, label: t('email.activity.filters.captured', { count: format.number(data.totals.captured) }) }]
                      : []),
                  ]}
                  onChange={setStatus}
                  aria-label={t('email.activity.filters.statusLabel')}
                />
                <div className={styles.filterSelect}>
                  <Select
                    aria-label={t('email.activity.filters.templateLabel')}
                    fieldSize="sm"
                    value={kind}
                    options={[
                      { value: ALL, label: t('email.activity.filters.allTemplates') },
                      ...data.kinds.map((facet) => ({ value: facet.value, label: `${facet.label} (${format.number(facet.count)})`, textValue: facet.label })),
                    ]}
                    onChange={(event) => setKind(event.currentTarget.value)}
                  />
                </div>
                {data.connectors.length > 0 && (
                  <div className={styles.filterSelect}>
                    <Select
                      aria-label={t('email.activity.filters.connectorLabel')}
                      fieldSize="sm"
                      value={connector}
                      options={[
                        { value: ALL, label: t('email.activity.filters.allConnectors') },
                        ...data.connectors.map((facet) => ({ value: facet.value, label: `${facet.label} (${format.number(facet.count)})`, textValue: facet.label })),
                      ]}
                      onChange={(event) => setConnector(event.currentTarget.value)}
                    />
                  </div>
                )}
              </div>

              {entries.length === 0 ? (
                <EmptyState
                  variant="centered"
                  icon={<MailSolidIcon size={28} />}
                  title={filtered ? t('email.activity.empty.filteredTitle') : t(PERIOD_EMPTY_KEYS[period])}
                  description={
                    filtered
                      ? t('email.activity.empty.filteredBody')
                      : t('email.activity.empty.periodBody')
                  }
                  action={filtered ? <Button type="button" variant="secondary" size="sm" onClick={clearFilters}>{t('email.activity.clearFilters')}</Button> : undefined}
                />
              ) : (
                <>
                  <DataTable className={directory.table} density="compact" aria-label={t('email.activity.title')}>
                    <DataTableHead><DataTableRow>
                      <DataTableHeader>{t('email.activity.table.colEmail')}</DataTableHeader>
                      <DataTableHeader className={directory.accessColumn}>{t('email.activity.table.colTemplate')}</DataTableHeader>
                      <DataTableHeader className={directory.statusColumn}>{t('email.activity.table.colStatus')}</DataTableHeader>
                      <DataTableHeader className={styles.timeColumn}>{t('email.activity.table.colTime')}</DataTableHeader>
                    </DataTableRow></DataTableHead>
                    <DataTableBody>
                      {entries.map((entry) => {
                        const active = selected?.id === entry.id
                        return (
                          <DataTableRow key={entry.id} aria-current={active || undefined}>
                            <DataTableCell>
                              <Button variant="ghost" align="start" className={directory.select}
                                ref={active ? selectedRow : undefined} aria-expanded={active} aria-controls={active ? panelId : undefined}
                                onClick={() => setSelectedId(entry.id)}>
                                <span className={directory.identity}>
                                  <span className={directory.initials}><MailSolidIcon size={16} aria-hidden="true" /></span>
                                  <span className={directory.identityText}><strong>{entry.subject}</strong><small>{entry.to}</small></span>
                                </span>
                              </Button>
                            </DataTableCell>
                            <DataTableCell className={directory.accessColumn}>{entry.kindLabel}</DataTableCell>
                            <DataTableCell className={directory.statusColumn}>
                              <span className={directory.status} data-tone={toneOf(entry) ?? 'neutral'}>
                                {entry.status === 'queued' && entry.error ? t(statusLabelKey(entry)) : t(STATUS_SHORT_KEYS[entry.status])}
                              </span>
                            </DataTableCell>
                            <DataTableCell className={styles.timeColumn}>
                              <time dateTime={entry.createdAt}>{relativeAgo(Date.parse(entry.createdAt), t, format)}</time>
                            </DataTableCell>
                          </DataTableRow>
                        )
                      })}
                    </DataTableBody>
                  </DataTable>
                  <div className={styles.footer}>
                    <span>{t('email.activity.matching', {
                      count: data.matching,
                      display: format.number(data.matching),
                      period: t(PERIOD_PHRASE_KEYS[result.period]),
                    })}</span>
                    {filtered && <Button variant="ghost" size="xs" onClick={clearFilters}>{t('email.activity.clearFilters')}</Button>}
                    {nextCursor && <Button variant="secondary" size="sm" onClick={showMore} disabled={loading || result.key !== queryKey} busy={loadingMore}>{t('email.activity.showMore')}</Button>}
                  </div>
                </>
              )}
            </div>
            {selected && (
              <Detail key={selected.id} panelId={panelId} entry={selected} onClose={() => {
                setSelectedId(null)
                selectedRow.current?.focus({ preventScroll: true })
              }} onOpenConnectors={onOpenConnectors} onOpenTemplate={onOpenTemplate} />
            )}
          </div>
        </>
      )}
    </WorkspaceSection>
  )
}

function Summary({
  data,
  period,
  capturing,
  onShowFailed,
  onShowWaiting,
}: {
  data: MailActivityResponse
  period: MailActivityPeriod
  capturing: boolean
  onShowFailed: () => void
  onShowWaiting: () => void
}) {
  const t = useT()
  const format = useFormat()
  const { queued, sent, failed, captured } = data.totals
  const attempts = sent + failed
  const rate = attempts > 0
    ? `${format.number((sent / attempts) * 100, {
        minimumFractionDigits: attempts >= 1000 ? 1 : 0,
        maximumFractionDigits: attempts >= 1000 ? 1 : 0,
      })}%`
    : null
  const peak = Math.max(
    1,
    ...data.buckets.map((bucket) => bucket.queued + bucket.sent + bucket.failed + bucket.captured),
  )
  const first = data.buckets[0]
  const last = data.buckets[data.buckets.length - 1]
  const attemptsLabel = t('email.activity.attempts', { count: attempts, display: format.number(attempts) })

  return (
    <div className={styles.summary} data-crowded={queued > 0 && (capturing || captured > 0) ? 'true' : undefined}>
      <div className={styles.tile}>
        <span className={styles.tileLabel}>{t('email.activity.tiles.sent')}</span>
        <span className={styles.tileValue}>{format.number(sent)}</span>
        <span className={styles.tileHint}>
          {rate ? t('email.activity.rateHint', { rate, attempts: attemptsLabel }) : t('email.activity.nothingSent')}
        </span>
      </div>

      {queued > 0 && (
        <div className={styles.tile} data-tone={data.waitingError ? 'warning' : undefined}>
          <span className={styles.tileLabel}>{t('email.activity.tiles.waiting')}</span>
          <span className={styles.tileValue}>{format.number(queued)}</span>
          <span className={styles.tileHint}>
            {data.waitingError ?? t('email.activity.waitingFallback')}{' '}
            {data.waitingError && (
              <Button type="button" variant="ghost" size="xs" className={styles.inlineAction} onClick={onShowWaiting}>
                {t('email.activity.showWaiting')}
              </Button>
            )}
          </span>
        </div>
      )}

      <div className={styles.tile} data-tone={failed > 0 ? 'danger' : undefined}>
        <span className={styles.tileLabel}>{t('email.activity.tiles.failed')}</span>
        <span className={styles.tileValue}>{format.number(failed)}</span>
        {data.lastFailure ? (
          <span className={styles.tileHint}>
            {t('email.activity.lastFailure', { time: relativeAgo(Date.parse(data.lastFailure.at), t, format) })}{' '}
            <Button type="button" variant="ghost" size="xs" className={styles.inlineAction} onClick={onShowFailed}>
              {t('email.activity.showFailures')}
            </Button>
          </span>
        ) : (
          <span className={styles.tileHint}>{t('email.activity.noFailures')}</span>
        )}
      </div>

      {(capturing || captured > 0) && (
        <div className={styles.tile} data-tone={captured > 0 ? 'warning' : undefined}>
          <span className={styles.tileLabel}>{t('email.activity.tiles.captured')}</span>
          <span className={styles.tileValue}>{format.number(captured)}</span>
          <span className={styles.tileHint}>
            {capturing ? t('email.activity.capturedDevHint') : t('email.activity.capturedHint')}
          </span>
        </div>
      )}

      <div className={styles.tile} data-wide="true">
        <span className={styles.tileLabel}>{t(period === '24h' ? 'email.activity.volumeByHour' : 'email.activity.volumeByDay')}</span>
        <ol className={styles.chart} aria-label={t('email.activity.chartLabel')}>
          {data.buckets.map((bucket) => {
            const total = bucket.queued + bucket.sent + bucket.failed + bucket.captured
            const label = `${formatBucket(bucket.start, period, format)}: ${
              total === 0
                ? t('email.activity.chartNone')
                : [
                    bucket.sent > 0 ? t('email.activity.bucket.sent', { count: format.number(bucket.sent) }) : '',
                    bucket.queued > 0 ? t('email.activity.bucket.waiting', { count: format.number(bucket.queued) }) : '',
                    bucket.failed > 0 ? t('email.activity.bucket.failed', { count: format.number(bucket.failed) }) : '',
                    bucket.captured > 0 ? t('email.activity.bucket.captured', { count: format.number(bucket.captured) }) : '',
                  ].filter(Boolean).join(', ')
            }`
            return (
              <li
                key={bucket.start}
                className={styles.column}
                title={label}
                style={{
                  '--queued': bucket.queued / peak,
                  '--sent': bucket.sent / peak,
                  '--failed': bucket.failed / peak,
                  '--captured': bucket.captured / peak,
                } as CSSProperties}
              >
                <span className={styles.srOnly}>{label}</span>
                <span className={styles.segment} data-status="failed" aria-hidden="true" />
                <span className={styles.segment} data-status="captured" aria-hidden="true" />
                <span className={styles.segment} data-status="queued" aria-hidden="true" />
                <span className={styles.segment} data-status="sent" aria-hidden="true" />
              </li>
            )
          })}
        </ol>
        {first && last && (
          <span className={styles.chartAxis} aria-hidden="true">
            <span>{formatBucket(first.start, period, format)}</span>
            <span>{period === '24h' ? t('email.activity.axisNow') : t('email.activity.axisToday')}</span>
          </span>
        )}
      </div>
    </div>
  )
}

function Detail({
  panelId,
  onClose,
  entry,
  onOpenConnectors,
  onOpenTemplate,
}: {
  panelId: string
  onClose: () => void
  entry: MailActivityEntry
  onOpenConnectors: () => void
  onOpenTemplate: (key: string) => void
}) {
  const t = useT()
  const format = useFormat()

  async function copy(value: string, what: 'address' | 'messageId') {
    try {
      await navigator.clipboard.writeText(value)
      pushToast({
        kind: 'success',
        title: translateNow(what === 'address' ? 'email.activity.detail.addressCopied' : 'email.activity.detail.messageIdCopied'),
      })
    } catch (err) {
      console.error('[ActivityTab] copy failed:', err)
      pushToast({
        kind: 'error',
        title: translateNow(what === 'address' ? 'email.activity.detail.copyAddressFailed' : 'email.activity.detail.copyMessageIdFailed'),
        body: getErrorMessage(err, translateNow('email.activity.detail.clipboardUnavailable')),
      })
    }
  }

  return (
    <DirectoryInspector id={panelId} label={t('email.activity.detail.label')} onClose={onClose}
      heading={<div className={directory.identityText}>
        <h3>{entry.subject}</h3>
        <small><time dateTime={entry.createdAt}>{formatFull(entry.createdAt, format)}</time></small>
      </div>}
      status={<span className={directory.status} data-tone={toneOf(entry) ?? 'neutral'}>{t(statusLabelKey(entry))}</span>}
    >
      {entry.status === 'failed' && (
        <Alert
          tone="danger"
          role="status"
          title={entry.error ?? t('email.activity.detail.deliveryFailed')}
          action={<Button variant="secondary" size="sm" onClick={onOpenConnectors}>{t('email.activity.detail.openConnectors')}</Button>}
        >
          {entry.attempts > 1
            ? t('email.activity.detail.stoppedAfter', { count: format.number(entry.attempts) })
            : t('email.activity.detail.notTrying')}{' '}
          {t('email.activity.detail.checkConnector')}
        </Alert>
      )}
      {entry.status === 'queued' && (
        <Alert
          tone={entry.error !== null ? 'warning' : 'info'}
          role="status"
          title={entry.error}
          action={entry.error !== null && !entry.nextAttemptAt && (
            <Button variant="secondary" size="sm" onClick={onOpenConnectors}>{t('email.activity.detail.openConnectors')}</Button>
          )}
        >
          {entry.error === null
            ? t('email.activity.detail.accepted')
            : entry.nextAttemptAt
              ? `${t('email.activity.detail.tried', { count: entry.attempts, display: format.number(entry.attempts) })} ${t('email.activity.detail.nextAttempt', { date: formatFull(entry.nextAttemptAt, format) })}`
              : t('email.activity.detail.held')}
        </Alert>
      )}
      {(entry.status === 'sent' || entry.status === 'captured') && entry.error !== null && (
        <Alert
          tone="warning"
          role="status"
          title={entry.error}
          action={entry.template && (
            <Button variant="secondary" size="sm" onClick={() => onOpenTemplate(entry.kind)}>{t('email.activity.detail.openTemplate')}</Button>
          )}
        />
      )}
      {entry.status === 'sent' && (
        <Alert tone="success">
          {t('email.activity.detail.acceptedBy', { connector: entry.connectorLabel ?? t('email.activity.detail.theConnector') })}
        </Alert>
      )}
      {entry.status === 'captured' && (
        <Alert tone="warning" role="status">
          {t('email.activity.detail.capturedNote')}
        </Alert>
      )}

      <dl className={ld.facts}>
        <div>
          <dt>{t('email.activity.detail.to')}</dt>
          <dd>
            <span className={ld.selectable}>{entry.to}</span>
            <Button type="button" variant="ghost" size="xs" onClick={() => copy(entry.to, 'address')}>{t('email.activity.detail.copy')}</Button>
          </dd>
        </div>
        <div>
          <dt>{t('email.activity.detail.template')}</dt>
          <dd>
            <span>{entry.kindLabel}</span>
            {entry.template && (
              <Button type="button" variant="ghost" size="xs" onClick={() => onOpenTemplate(entry.kind)}>{t('email.activity.detail.open')}</Button>
            )}
          </dd>
        </div>
        {entry.sentBy !== null && (
          <div>
            <dt>{t('email.activity.detail.sentBy')}</dt>
            <dd>{entry.sentBy}</dd>
          </div>
        )}
        <div>
          <dt>{t('email.activity.detail.connector')}</dt>
          <dd>
            {entry.connectorLabel ??
              (entry.status === 'captured' ? t('email.activity.detail.noneNotSent') : entry.status === 'queued' ? t('email.activity.detail.notTriedYet') : t('email.activity.detail.unknown'))}
          </dd>
        </div>
        {entry.attempts > 1 && (
          <div>
            <dt>{t('email.activity.detail.attempts')}</dt>
            <dd>{format.number(entry.attempts)}</dd>
          </div>
        )}
        {entry.durationMs !== null && (
          <div>
            <dt>{t(entry.status === 'failed' ? 'email.activity.detail.failedAfter' : 'email.activity.detail.handoverTook')}</dt>
            <dd>{formatDuration(entry.durationMs, format)}</dd>
          </div>
        )}
        {entry.providerMessageId && (
          <div>
            <dt>{t('email.activity.detail.providerMessageId')}</dt>
            <dd>
              <code className={ld.selectable}>{entry.providerMessageId}</code>
              <Button type="button" variant="ghost" size="xs" onClick={() => copy(entry.providerMessageId ?? '', 'messageId')}>{t('email.activity.detail.copy')}</Button>
            </dd>
          </div>
        )}
      </dl>

      {entry.body !== null && (
        <section className={styles.message} aria-label={t('email.activity.detail.message')}>
          <h4>{t('email.activity.detail.message')}</h4>
          <pre>{entry.body}</pre>
        </section>
      )}
    </DirectoryInspector>
  )
}
