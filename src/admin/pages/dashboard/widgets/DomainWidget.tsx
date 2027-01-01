import { GlobeSolidIcon } from 'pixel-art-icons/icons/globe-solid'
import type { DashboardWidgetRendererProps } from '@core/dashboard'
import { Widget } from '@ui/components/Widget'
import { useDomainStats } from '../hooks/useDashboardStats'
import { WidgetLoadError, WidgetRetry } from './WidgetLoadError'
import { useT } from '@admin/i18n'
import styles from './widgets.module.css'

export function DomainWidget({ span, editing }: DashboardWidgetRendererProps) {
  const t = useT()
  const { data, loading, error, refresh } = useDomainStats()
  const publicOrigin = data?.publicOrigin

  return (
    <Widget
      widgetId="domain"
      title={t('dashboard.widgets.heading.domain')}
      icon={GlobeSolidIcon}
      tint="sky"
      span={span}
      editing={editing}
      loading={loading}
      action={<WidgetRetry error={error} editing={editing} onRetry={refresh} />}
    >
      <WidgetLoadError message={error} />
      {publicOrigin && (
        <>
          <p className={styles.domainName}>{publicOrigin.replace(/^https?:\/\//, '')}</p>
          <p className={styles.widgetHint}>
            {publicOrigin.startsWith('https://') ? t('dashboard.widgets.domain.https') : t('dashboard.widgets.domain.configured')}
          </p>
        </>
      )}
      {publicOrigin === null && (
        <>
          <p className={styles.widgetHint}>{t('dashboard.widgets.domain.notConfigured')}</p>
          <p className={styles.widgetHint}>{t('dashboard.widgets.domain.setEnvBefore')} <code>PUBLIC_ORIGIN</code> {t('dashboard.widgets.domain.setEnvAfter')}</p>
        </>
      )}
    </Widget>
  )
}
