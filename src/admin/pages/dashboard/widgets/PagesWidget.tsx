/**
 * Pages widget — total published / drafts / scheduled counts pulled
 * from `usePagesStats()`. The "+N this week" delta reads
 * `deltaPublishedThisWeek` from the server-side count of pages
 * whose `published_at` is within the trailing 7 days.
 *
 * Loading state: passing `loading={isLoading}` to `<Widget>` is the
 * entire skeleton story. The Widget primitive renders the universal
 * skeleton body until `stats` resolves; we gate the real children on
 * `stats &&` so they never see a null value.
 */
import { FileTextSolidIcon } from 'pixel-art-icons/icons/file-text-solid'
import { StatValue, Delta } from '@ui/components/charts'
import type { DashboardWidgetRendererProps } from '@core/dashboard'
import { Widget } from '@ui/components/Widget'
import { usePagesStats } from '../hooks/useDashboardStats'
import { WidgetLoadError, WidgetRetry } from './WidgetLoadError'
import { useFormat, useT } from '@admin/i18n'
import styles from './widgets.module.css'

export function PagesWidget({ span, editing }: DashboardWidgetRendererProps) {
  const t = useT()
  const format = useFormat()
  const { data: stats, loading, error, refresh } = usePagesStats()
  return (
    <Widget
      widgetId="pages"
      title={t('dashboard.widgets.heading.pages')}
      icon={FileTextSolidIcon}
      tint="lilac"
      span={span}
      editing={editing}
      loading={loading}
      action={<WidgetRetry error={error} editing={editing} onRetry={refresh} />}
    >
      <WidgetLoadError message={error} />
      {stats && (
        <>
          <StatValue
            value={format.number(stats.published)}
            sub={(
              <>
                <span>{t('dashboard.widgets.pages.published')}</span>
                {stats.deltaPublishedThisWeek > 0 && (
                  <Delta>{t('dashboard.widgets.pages.deltaWeek', { count: stats.deltaPublishedThisWeek })}</Delta>
                )}
              </>
            )}
          />
          <div className={styles.subFootRow}>
            <span>{t('dashboard.widgets.pages.drafts', { count: stats.drafts })}</span>
            <span>{t('dashboard.widgets.pages.scheduled', { count: stats.scheduled })}</span>
          </div>
        </>
      )}
    </Widget>
  )
}
