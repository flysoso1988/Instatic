import { useParams } from '@admin/lib/routing'
import { useAsyncResource } from '@admin/lib/useAsyncResource'
import type { CmsPluginsPayload, PluginAdminPageRoute } from '@core/plugin-sdk'
import { listCmsPlugins } from '@core/persistence'
import { AdminPageLayout } from '@admin/layouts/AdminPageLayout'
import { useT } from '@admin/i18n'
import { PluginPageRenderer } from './components/PluginPageRenderer/PluginPageRenderer'
import styles from './PluginsPage.module.css'

const emptyPayload: CmsPluginsPayload = { plugins: [], adminPages: [] }

function pageHeading(page: PluginAdminPageRoute): string {
  return page.content.heading ?? page.title
}

function pageDescription(page: PluginAdminPageRoute): string | undefined {
  if (page.content.kind === 'map' && page.content.body) return page.content.body
  return undefined
}

export function PluginPage() {
  const t = useT()
  const { pluginId = '', pageId = '' } = useParams()
  const { data, loading, error } = useAsyncResource(() => listCmsPlugins(), [], {
    fallbackError: t('plugins.page.loadFailed'),
  })
  const payload: CmsPluginsPayload = data ?? emptyPayload

  const page: PluginAdminPageRoute | null = payload.adminPages.find((candidate) =>
    candidate.pluginId === pluginId && candidate.id === pageId
  ) ?? null

  if (loading) {
    return (
      <AdminPageLayout
        workspace="pluginPage"
        title={t('plugins.page.title')}
        titleId="plugin-page-title"
        loading
      />
    )
  }

  if (error) {
    return (
      <AdminPageLayout workspace="pluginPage" title={t('plugins.page.title')} titleId="plugin-page-title">
        <p className={styles.error} role="alert">{error}</p>
      </AdminPageLayout>
    )
  }

  if (!page) {
    return (
      <AdminPageLayout
        workspace="pluginPage"
        title={t('plugins.page.unavailableTitle')}
        titleId="plugin-page-title"
        description={t('plugins.page.unavailableDescription')}
      />
    )
  }

  // An app page is a full application with its own header, so the host draws
  // no title above it; the heading still names the region for screen readers.
  if (page.content.kind === 'app') {
    return (
      <AdminPageLayout workspace="pluginPage">
        <section
          className={styles.pluginPageBody}
          aria-label={page.content.heading}
          data-testid="plugin-page-admin-canvas"
        >
          <PluginPageRenderer page={page} />
        </section>
      </AdminPageLayout>
    )
  }

  return (
    <AdminPageLayout
      workspace="pluginPage"
      title={pageHeading(page)}
      titleId="plugin-page-title"
      description={pageDescription(page) ?? page.pluginName}
    >
      <div className={styles.pluginPageBody} data-testid="plugin-page-admin-canvas">
        <PluginPageRenderer page={page} />
      </div>
    </AdminPageLayout>
  )
}
