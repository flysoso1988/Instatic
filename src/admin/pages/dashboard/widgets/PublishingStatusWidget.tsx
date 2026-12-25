import { useAsyncResource } from '@admin/lib/useAsyncResource'
import type { DashboardWidgetRendererProps } from '@core/dashboard'
import { ApiError } from '@core/http'
import { getCmsPublishStatus } from '@core/persistence'
import { Button } from '@ui/components/Button'
import { Widget } from '@ui/components/Widget'
import { cn } from '@ui/cn'
import { ZapSolidIcon } from 'pixel-art-icons/icons/zap-solid'
import { useFormat, useT } from '@admin/i18n'
import styles from './widgets.module.css'

export function PublishingStatusWidget({ span, editing }: DashboardWidgetRendererProps) {
  const t = useT()
  const format = useFormat()
  const { data, loading, error, refresh } = useAsyncResource(async (signal) => {
    try {
      return { status: await getCmsPublishStatus({ signal }) }
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) return { status: null }
      throw err
    }
  }, [])
  const status = data?.status

  return (
    <Widget
      widgetId="status"
      title={t('dashboard.widgets.heading.status')}
      icon={ZapSolidIcon}
      tint="mint"
      span={span}
      editing={editing}
      loading={loading}
      action={error && !editing && (
        <Button variant="ghost" size="sm" onClick={refresh}>{t('common.retry')}</Button>
      )}
    >
      {error && <p className={styles.widgetHint} role="status">{t('dashboard.widgets.status.loadFailed')}</p>}
      {status === null && (
        <p className={styles.widgetHint} role="status">{t('dashboard.widgets.status.noPermission')}</p>
      )}
      {status && (
        <>
          <p className={styles.publishState}>
            <span className={cn(styles.dot, status.hasPublishedVersion ? styles.dotGreen : styles.dotMuted)} aria-hidden="true" />
            {status.hasPublishedVersion ? t('dashboard.widgets.status.published') : t('dashboard.widgets.status.notPublished')}
          </p>
          {status.hasPublishedVersion && (
            <p className={styles.widgetHint}>
              {status.draftMatchesPublished ? t('dashboard.widgets.status.upToDate') : t('dashboard.widgets.status.unpublishedChanges')}
            </p>
          )}
          {status.lastPublishedAt && (
            <p className={styles.widgetHint}>
              {t('dashboard.widgets.status.lastPublishedBefore')}{' '}
              <time dateTime={status.lastPublishedAt}>
                {format.date(status.lastPublishedAt, { dateStyle: 'medium', timeStyle: 'short' })}
              </time>
            </p>
          )}
        </>
      )}
    </Widget>
  )
}
