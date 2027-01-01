import { useAgentStore } from '@admin/ai/useAgentStore'
import { formatCost, formatNumber } from '@admin/ai/usageFormat'
import { Button } from '@ui/components/Button'
import { Tooltip } from '@ui/components/Tooltip'
import { useT, type TFunction } from '@admin/i18n'
import {
  CONTEXT_METER_SEGMENT_COUNT,
  getContextMeterMetrics,
  type ContextMeterTone,
} from './contextMeterMetrics'
import styles from './ContextMeter.module.css'

interface ContextMeterProps {
  /** Active selection, used to reject a snapshot measured by another provider/model. */
  credentialId: string | null
  modelId: string | null
  /** Active model's max context window, or null when unknown (hides the meter). */
  windowTokens: number | null
  pricing: {
    inputPerMTok: number
    outputPerMTok: number
  } | null
}

function compactTokens(tokens: number): string {
  if (tokens >= 1_000_000) {
    return `${Math.round((tokens / 1_000_000) * 10) / 10}M`
  }
  if (tokens >= 1000) return `${Math.round(tokens / 1000)}K`
  return String(tokens)
}

function formatRate(value: number): string {
  if (value === 0) return '$0'
  const amount = value < 1 ? value.toFixed(2) : String(Math.round(value * 100) / 100)
  return `$${amount}`
}

function toneLabel(tone: ContextMeterTone, t: TFunction): string {
  if (tone === 'healthy') return t('site.agentPanel.context.toneComfortable')
  if (tone === 'warning') return t('site.agentPanel.context.toneWarning')
  if (tone === 'danger') return t('site.agentPanel.context.toneDanger')
  return t('site.agentPanel.context.toneUnmeasured')
}

function Segments({ filled }: { filled: number }) {
  return Array.from({ length: CONTEXT_METER_SEGMENT_COUNT }, (_, index) => (
    <span
      key={index}
      data-context-segment=""
      data-filled={index < filled ? 'true' : 'false'}
    />
  ))
}

export function ContextMeter({ credentialId, modelId, windowTokens, pricing }: ContextMeterProps) {
  const t = useT()
  const usage = useAgentStore((state) => state.agentUsage)

  if (windowTokens === null || windowTokens <= 0) return null

  const selectionOwnsContext = usage.contextCredentialId === credentialId
    && usage.contextModelId === modelId
  const conversationIsEmpty = usage.promptTokens === 0
    && usage.completionTokens === 0
    && usage.cacheReadTokens === 0
    && usage.cacheCreationTokens === 0
    && usage.costUsd === 0
  const currentContext = selectionOwnsContext && usage.contextTokens !== null
    ? usage.contextTokens
    : conversationIsEmpty
      ? 0
      : null
  const metrics = getContextMeterMetrics(currentContext, windowTokens)
  const valueText = metrics.measured
    ? t('site.agentPanel.context.valueMeasured', {
        remaining: formatNumber(metrics.remainingTokens),
        total: formatNumber(windowTokens),
        percent: metrics.remainingPercentage ?? 0,
      })
    : t('site.agentPanel.context.valueUnmeasured', { total: formatNumber(windowTokens) })

  const details = (
    <div className={styles.details}>
      <div className={styles.detailsHeader}>
        <div>
          <span className={styles.eyebrow}>{t('site.agentPanel.context.eyebrow')}</span>
          <strong className={styles.contextHeadline}>
            {metrics.measured
              ? t('site.agentPanel.context.availablePercent', { percent: metrics.remainingPercentage ?? 0 })
              : t('site.agentPanel.context.waitingForResponse')}
          </strong>
        </div>
        <span className={styles.status} data-tone={metrics.tone}>
          {toneLabel(metrics.tone, t)}
        </span>
      </div>

      <div className={styles.detailsGauge} data-tone={metrics.tone} aria-hidden="true">
        <Segments filled={metrics.filledSegments} />
      </div>

      <div className={styles.contextNumbers}>
        {metrics.measured ? (
          <>
            <span>{t('site.agentPanel.context.used', { tokens: compactTokens(metrics.usedTokens) })}</span>
            <span>{t('site.agentPanel.context.available', { tokens: compactTokens(metrics.remainingTokens) })}</span>
          </>
        ) : (
          <>
            <span>{t('site.agentPanel.context.updatesAfterNext')}</span>
            <span>{t('site.agentPanel.context.window', { tokens: compactTokens(windowTokens) })}</span>
          </>
        )}
      </div>

      <div className={styles.billingHeader}>
        <span className={styles.eyebrow}>{t('site.agentPanel.context.billingHeader')}</span>
        <strong>{formatCost(usage.costUsd)}</strong>
      </div>
      <dl className={styles.usageGrid}>
        <div>
          <dt>{t('site.agentPanel.context.input')}</dt>
          <dd>{formatNumber(usage.promptTokens)}</dd>
        </div>
        <div>
          <dt>{t('site.agentPanel.context.output')}</dt>
          <dd>{formatNumber(usage.completionTokens)}</dd>
        </div>
        <div>
          <dt>{t('site.agentPanel.context.cacheRead')}</dt>
          <dd>{formatNumber(usage.cacheReadTokens)}</dd>
        </div>
        <div>
          <dt>{t('site.agentPanel.context.cacheWrite')}</dt>
          <dd>{formatNumber(usage.cacheCreationTokens)}</dd>
        </div>
      </dl>

      {pricing && (
        <div className={styles.pricing}>
          <span>{t('site.agentPanel.context.pricingHeader')}</span>
          <strong>
            {t('site.agentPanel.context.pricingRates', {
              input: formatRate(pricing.inputPerMTok),
              output: formatRate(pricing.outputPerMTok),
            })}
          </strong>
        </div>
      )}
    </div>
  )

  return (
    <Tooltip content={details} side="top" align="end" size="wide" openOnFocus>
      <Button
        variant="ghost"
        size="xs"
        className={styles.meter}
        data-tone={metrics.tone}
        data-filled-segments={metrics.filledSegments}
        aria-label={t('site.agentPanel.context.ariaLabel', { value: valueText })}
      >
        <span className={styles.battery} aria-hidden="true">
          <Segments filled={metrics.filledSegments} />
        </span>
      </Button>
    </Tooltip>
  )
}
