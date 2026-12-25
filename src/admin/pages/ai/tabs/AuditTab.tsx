/**
 * Audit tab — site-wide AI usage rollups.
 *
 * Usage rollups stitched into one view:
 *   • Totals strip            — tokens in/out, USD cost, distinct chats.
 *   • Top users               — table sorted by cost.
 *   • Per-surface breakdown   — table with one row per chat scope.
 *   • Daily bars              — sparkline-style cost-per-day bar list.
 *
 * Sourced from the audit endpoint for the selected time range.
 */

import { Alert } from '@ui/components/Alert'
import { useState, type CSSProperties } from 'react'
import { useAsyncResource } from '@admin/lib/useAsyncResource'
import { Select } from '@ui/components/Select'
import { WorkspaceSection } from '@admin/shared/SettingsWorkspace/WorkspaceSection'
import { useFormat, useT, type TFunction, type TranslationKey } from '@admin/i18n'
import {
  listAiAudit,
  type AiAuditResponse,
  type AiUsageByDayRow,
  type AiUsageByModelRow,
  type AiUsageByScopeRow,
  type AiUsageByUserRow,
} from '../../../ai/api'
import { UsageTablePanel } from './UsageTablePanel'
import styles from '@admin/shared/SettingsWorkspace/SettingsWorkspace.module.css'

type Range = 'today' | '7d' | '30d' | 'all'

type Format = ReturnType<typeof useFormat>

const RANGE_OPTIONS: Array<{ value: Range; labelKey: TranslationKey }> = [
  { value: 'today', labelKey: 'ai.audit.range.today' },
  { value: '7d', labelKey: 'ai.audit.range.d7' },
  { value: '30d', labelKey: 'ai.audit.range.d30' },
  { value: 'all', labelKey: 'ai.audit.range.all' },
]

// "All time" is implemented as a long lookback rather than a separate
// no-filter path so the server has exactly one query shape to optimise.
// 365 days × 10 years comfortably outlasts any realistic self-hosted
// installation that wants to see lifetime AI cost on a single page.
const ALL_TIME_LOOKBACK_DAYS = 365 * 10

function rangeToSinceIso(range: Range): string {
  const now = new Date()
  if (range === 'today') {
    // "Today" means since the start of the operator's LOCAL calendar day, not
    // UTC midnight. setHours (local) then toISOString yields the correct UTC
    // instant for that local-midnight boundary — so an operator at UTC+2 at
    // 20:30 still sees the whole day's activity instead of an off-by-timezone
    // empty window.
    const start = new Date(now)
    start.setHours(0, 0, 0, 0)
    return start.toISOString()
  }
  const days = range === '7d' ? 7 : range === '30d' ? 30 : ALL_TIME_LOOKBACK_DAYS
  const start = new Date(now)
  start.setDate(start.getDate() - days)
  return start.toISOString()
}

export function AuditTab() {
  const t = useT()
  const [range, setRange] = useState<Range>('30d')
  // Pass the viewer's IANA zone so the server buckets the daily rollup into
  // the operator's calendar day, not UTC. Matches the local-day boundary that
  // rangeToSinceIso already uses for the window filter.
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const { data, loading, error } = useAsyncResource(
    () => listAiAudit(rangeToSinceIso(range), timeZone),
    [range, timeZone],
    { fallbackError: t('ai.audit.loadError') },
  )
  const rangeOptions = RANGE_OPTIONS.map(({ value, labelKey }) => ({ value, label: t(labelKey) }))

  return (
    <WorkspaceSection title={t('ai.audit.title')} actions={
      <div className={styles.auditRange}>
        <Select aria-label={t('ai.audit.rangeLabel')} fieldSize="sm" value={range} options={rangeOptions}
          onChange={(event) => {
            const option = RANGE_OPTIONS.find(({ value }) => value === event.currentTarget.value)
            if (option) setRange(option.value)
          }}
        />
      </div>
    }>
      {error && <Alert tone="danger">{error}</Alert>}

      {loading && !data && (
        <div className={styles.emptyState}>{t('common.loading')}</div>
      )}

      {data && (
        <>
          <TotalsRow data={data} />
          <ModelsPanel rows={data.byModel} />
          <div className={styles.auditPanels}>
            <UsersPanel rows={data.byUser} />
            <ScopesPanel rows={data.byScope} />
          </div>
          <DaysPanel rows={data.byDay} />
        </>
      )}
    </WorkspaceSection>
  )
}

const PROVIDER_NAMES: Record<string, string> = {
  anthropic: 'Anthropic',
  openai: 'OpenAI',
  ollama: 'Ollama',
  openrouter: 'OpenRouter',
}

function providerLabel(providerId: string, t: TFunction): string {
  if (providerId === 'openai-compatible') return t('ai.providers.specs.openaiCompatible.label')
  if (providerId === 'unknown') return t('ai.audit.unknownProvider')
  return PROVIDER_NAMES[providerId] ?? providerId
}

/** USD spend: $0.00, the tiny-value label, else 2-dp grouped. */
function formatUsd(usd: number, format: Format, lessThanCent: string): string {
  if (usd === 0) return '$0.00'
  if (usd < 0.01) return lessThanCent
  if (usd < 1) return `$${format.number(usd, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  return `$${format.number(usd, { maximumFractionDigits: 2 })}`
}

function ModelsPanel({ rows }: { rows: AiUsageByModelRow[] }) {
  const t = useT()
  const format = useFormat()
  const lessThanCent = t('ai.audit.lessThanCent')
  return (
    <UsageTablePanel<AiUsageByModelRow>
      title={t('ai.audit.panels.byModel')}
      hint={t('ai.audit.counts.models', { count: rows.length, display: format.number(rows.length) })}
      rows={rows}
      rowKey={(row) => `${row.providerId}:${row.modelId}`}
      emptyLabel={t('ai.audit.panels.byModelEmpty')}
      columns={[
        { header: t('ai.audit.cols.provider'), cell: (row) => providerLabel(row.providerId, t) },
        { header: t('ai.audit.cols.model'), cell: (row) => <code>{row.modelId}</code> },
        { header: t('ai.audit.cols.chats'), numeric: true, cell: (row) => format.number(row.chatCount) },
        { header: t('ai.audit.cols.input'), numeric: true, cell: (row) => format.number(row.promptTokens) },
        { header: t('ai.audit.cols.output'), numeric: true, cell: (row) => format.number(row.completionTokens) },
        { header: t('ai.audit.cols.spend'), numeric: true, cell: (row) => formatUsd(row.costUsd, format, lessThanCent) },
      ]}
    />
  )
}

function TotalsRow({ data }: { data: AiAuditResponse }) {
  const t = useT()
  const format = useFormat()
  const lessThanCent = t('ai.audit.lessThanCent')
  const { totals } = data
  // Cache-hit ratio: cached reads vs. total input the model consumed. Only
  // meaningful when the operator's using a provider that supports caching
  // (Anthropic today); OpenAI/Ollama report zero and the panel hides the
  // card. Total denominator = promptTokens (uncached billed input) +
  // cacheReadTokens (cached billed at ~10%) + cacheCreationTokens (write
  // surcharge applied once per cache lifetime).
  const cacheDenom = totals.promptTokens + totals.cacheReadTokens + totals.cacheCreationTokens
  const cacheHitPct = cacheDenom > 0
    ? Math.round((totals.cacheReadTokens / cacheDenom) * 100)
    : 0
  const showCache = totals.cacheReadTokens > 0 || totals.cacheCreationTokens > 0

  return (
    <div className={styles.auditTotalsRow}>
      <div className={styles.auditTotalCard}>
        <span className={styles.auditTotalLabel}>{t('ai.audit.totals.spend')}</span>
        <span className={styles.auditTotalValue}>{formatUsd(totals.costUsd, format, lessThanCent)}</span>
        <span className={styles.auditTotalHint}>
          {t('ai.audit.totals.spendHint')}
        </span>
      </div>
      <div className={styles.auditTotalCard}>
        <span className={styles.auditTotalLabel}>{t('ai.audit.totals.chats')}</span>
        <span className={styles.auditTotalValue}>{format.number(totals.chatCount)}</span>
        <span className={styles.auditTotalHint}>{t('ai.audit.totals.chatsHint')}</span>
      </div>
      <div className={styles.auditTotalCard}>
        <span className={styles.auditTotalLabel}>{t('ai.audit.totals.inputTokens')}</span>
        <span className={styles.auditTotalValue}>{format.number(totals.promptTokens)}</span>
        <span className={styles.auditTotalHint}>
          {showCache
            ? t('ai.audit.totals.inputCacheHint', { count: format.number(totals.cacheReadTokens) })
            : t('ai.audit.totals.inputNoCacheHint')}
        </span>
      </div>
      <div className={styles.auditTotalCard}>
        <span className={styles.auditTotalLabel}>
          {showCache ? t('ai.audit.totals.cacheHit') : t('ai.audit.totals.outputTokens')}
        </span>
        <span className={styles.auditTotalValue}>
          {showCache ? `${format.number(cacheHitPct)}%` : format.number(totals.completionTokens)}
        </span>
        <span className={styles.auditTotalHint}>
          {showCache
            ? t('ai.audit.totals.cacheHitHint')
            : t('ai.audit.totals.outputHint')}
        </span>
      </div>
    </div>
  )
}

function UsersPanel({ rows }: { rows: AiUsageByUserRow[] }) {
  const t = useT()
  const format = useFormat()
  const lessThanCent = t('ai.audit.lessThanCent')
  return (
    <UsageTablePanel<AiUsageByUserRow>
      title={t('ai.audit.panels.topUsers')}
      hint={t('ai.audit.counts.users', { count: rows.length, display: format.number(rows.length) })}
      rows={rows}
      rowKey={(row) => row.userId}
      emptyLabel={t('ai.audit.panels.topUsersEmpty')}
      columns={[
        { header: t('ai.audit.cols.user'), cell: (row) => row.userLabel },
        { header: t('ai.audit.cols.chats'), numeric: true, cell: (row) => format.number(row.chatCount) },
        { header: t('ai.audit.cols.input'), numeric: true, cell: (row) => format.number(row.promptTokens) },
        { header: t('ai.audit.cols.output'), numeric: true, cell: (row) => format.number(row.completionTokens) },
        { header: t('ai.audit.cols.spend'), numeric: true, cell: (row) => formatUsd(row.costUsd, format, lessThanCent) },
      ]}
    />
  )
}

function ScopesPanel({ rows }: { rows: AiUsageByScopeRow[] }) {
  const t = useT()
  const format = useFormat()
  const lessThanCent = t('ai.audit.lessThanCent')
  return (
    <UsageTablePanel<AiUsageByScopeRow>
      title={t('ai.audit.panels.bySurface')}
      hint={t('ai.audit.counts.scopes', { count: rows.length, display: format.number(rows.length) })}
      rows={rows}
      rowKey={(row) => row.scope}
      emptyLabel={t('ai.audit.panels.bySurfaceEmpty')}
      columns={[
        { header: t('ai.audit.cols.scope'), cellClassName: styles.auditScopeLabel, cell: (row) => row.scope },
        { header: t('ai.audit.cols.chats'), numeric: true, cell: (row) => format.number(row.chatCount) },
        {
          header: t('ai.audit.cols.tokens'),
          numeric: true,
          cell: (row) => format.number(row.promptTokens + row.completionTokens),
        },
        { header: t('ai.audit.cols.spend'), numeric: true, cell: (row) => formatUsd(row.costUsd, format, lessThanCent) },
      ]}
    />
  )
}

function DaysPanel({ rows }: { rows: AiUsageByDayRow[] }) {
  const t = useT()
  const format = useFormat()
  const lessThanCent = t('ai.audit.lessThanCent')
  // Derive the max cost so each bar reads as a proportion of the busiest
  // day in the window. Cheap, no need for a chart library.
  const maxCost = rows.reduce((acc, r) => Math.max(acc, r.costUsd), 0)

  return (
    <div className={styles.auditPanel}>
      <div className={styles.auditPanelHeader}>
        <h3 className={styles.auditPanelTitle}>{t('ai.audit.panels.dailySpend')}</h3>
        <span className={styles.auditPanelHint}>{t('ai.audit.counts.days', { count: rows.length, display: format.number(rows.length) })}</span>
      </div>
      <div className={styles.auditChartShell}>
        {rows.length === 0 ? (
          <p className={styles.auditEmptyRow}>{t('ai.audit.panels.dailySpendEmpty')}</p>
        ) : (
          <ul className={styles.auditDayList}>
            {rows.map((row) => {
              const widthPct = maxCost > 0 ? Math.max(2, (row.costUsd / maxCost) * 100) : 0
              const fillStyle = { '--day-bar-pct': `${widthPct}%` } as CSSProperties
              return (
                <li key={row.day} className={styles.auditDayItem}>
                  <span>{row.day}</span>
                  <span className={styles.auditDayBar}>
                    <span className={styles.auditDayBarFill} style={fillStyle} />
                  </span>
                  <span className={styles.auditDayCost}>{formatUsd(row.costUsd, format, lessThanCent)}</span>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
