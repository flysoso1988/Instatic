import type { TemplateRenderDataContext } from '@core/templates/dynamicBindings'
/**
 * The "Search & social" and "Head tags" tab panels a settings dialog adds to
 * its own `<Tabs>`. The editor itself loads lazily, when one of the panels
 * first opens, so it stays out of the Site editor body bundle.
 */
import { Suspense, lazy } from 'react'
import { useT } from '@admin/i18n'
import type { PageSeo } from '@core/page-tree'
import { Tab, TabPanel } from '@ui/components/Tabs'
import { SearchSolidIcon } from 'pixel-art-icons/icons/search-solid'
import { CodeIcon } from 'pixel-art-icons/icons/code'
import { SkeletonBlock } from '@ui/components/Skeleton'

const PageSeoEditor = lazy(() =>
  import('./PageSeoEditor').then((m) => ({ default: m.PageSeoEditor })),
)

export function PageSeoTabs() {
  const t = useT()
  return <>
    <Tab value="search"><SearchSolidIcon size={14} aria-hidden="true" />{t('shared.pageSeo.tabSearchSocial')}</Tab>
    <Tab value="head"><CodeIcon size={14} aria-hidden="true" />{t('shared.pageSeo.tabHeadTags')}</Tab>
  </>
}

interface PageSeoTabPanelsProps {
  value: PageSeo
  inherited?: PageSeo
  previewContext?: TemplateRenderDataContext
  onChange: (next: PageSeo) => void
  pageTitle: string
  /** Shown above both sections (e.g. how a template's settings apply to its entries). */
  note?: string
}

export function PageSeoTabPanels({ value, inherited, previewContext, onChange, pageTitle, note }: PageSeoTabPanelsProps) {
  const t = useT()
  return (
    <>
      <TabPanel value="search">
        <Suspense fallback={<SkeletonBlock minHeight={320} ariaLabel={t('shared.pageSeo.loadingSearch')} />}>
          <PageSeoEditor inherited={inherited} previewContext={previewContext} section="search" value={value} onChange={onChange} pageTitle={pageTitle} note={note} />
        </Suspense>
      </TabPanel>
      <TabPanel value="head">
        <Suspense fallback={<SkeletonBlock minHeight={320} ariaLabel={t('shared.pageSeo.loadingHead')} />}>
          <PageSeoEditor inherited={inherited} previewContext={previewContext} section="head" value={value} onChange={onChange} pageTitle={pageTitle} note={note} />
        </Suspense>
      </TabPanel>
    </>
  )
}
