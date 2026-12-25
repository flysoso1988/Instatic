/**
 * Posts widget — total post count + daily-publish histogram for the
 * last 28 days. Data comes from `usePostsStats()` (server-side
 * aggregated from `data_rows.published_at` across every
 * `kind: 'postType'` table).
 *
 * Skeleton: `loading={stats === null}` and the Widget primitive
 * handles the rest.
 */
import { PenSquareSolidIcon } from 'pixel-art-icons/icons/pen-square-solid'
import { Bars, StatValue } from '@ui/components/charts'
import type { DashboardWidgetRendererProps } from '@core/dashboard'
import { Widget } from '@ui/components/Widget'
import { usePostsStats } from '../hooks/useDashboardStats'
import { WidgetLoadError, WidgetRetry } from './WidgetLoadError'
import { useFormat, useT } from '@admin/i18n'

// The last six days of the 28-day histogram are highlighted.
const ACCENT_INDEXES = [22, 23, 24, 25, 26, 27]

export function PostsWidget({ span, editing }: DashboardWidgetRendererProps) {
  const t = useT()
  const format = useFormat()
  const { data: stats, loading, error, refresh } = usePostsStats()
  return (
    <Widget
      widgetId="posts"
      title={t('dashboard.widgets.heading.posts')}
      icon={PenSquareSolidIcon}
      tint="peach"
      span={span}
      editing={editing}
      loading={loading}
      action={<WidgetRetry error={error} editing={editing} onRetry={refresh} />}
    >
      <WidgetLoadError message={error} />
      {stats && (
        <>
          <StatValue
            value={format.number(stats.total)}
            sub={(
              stats.categories === 0
                ? <span>{t('dashboard.widgets.posts.totalNoCategories')}</span>
                : <span>{t('dashboard.widgets.posts.totalCategories', { count: stats.categories })}</span>
            )}
          />
          <Bars data={stats.daily28} accentIndexes={ACCENT_INDEXES} />
        </>
      )}
    </Widget>
  )
}
