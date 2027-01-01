import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useT, type TFunction, type TranslationKey } from '@admin/i18n'
import { useAsyncResource } from '@admin/lib/useAsyncResource'
import type { Page, PageSeo, PageTemplateConfig, TemplateTarget } from '@core/page-tree'
import {
  normalizePageSlug,
  pageSlugDuplicateError,
  parsePageSeo,
  pageSlugError,
} from '@core/page-tree'
import { listCmsDataTables } from '@core/persistence/cmsData'
import type { DataTable } from '@core/data/schemas'
import { Button } from '@ui/components/Button'
import { Checkbox } from '@ui/components/Checkbox'
import { Dialog } from '@ui/components/Dialog'
import { Input } from '@ui/components/Input'
import { Select } from '@ui/components/Select'
import { Tab, TabList, TabPanel, Tabs } from '@ui/components/Tabs'
import { LayoutSolidIcon } from 'pixel-art-icons/icons/layout-solid'
import { PageSeoTabs, PageSeoTabPanels, pageSeoProblem } from '@admin/shared/PageSeoEditor'
import dialogStyles from '../SiteCreateDialog/SiteCreateDialog.module.css'

export interface TemplateSettingsPayload {
  title: string
  slug: string
  template: PageTemplateConfig
  /** Normalised head settings; null clears them. */
  seo: PageSeo | null
}

type SettingsTab = 'template' | 'search' | 'head'

/** What a template's head settings mean, per target kind. */
const SEO_NOTES: Record<TemplateTarget['kind'], TranslationKey> = {
  everywhere: 'shared.templateSettings.seoNoteEverywhere',
  postTypes: 'shared.templateSettings.seoNotePostTypes',
  notFound: 'shared.templateSettings.seoNoteNotFound',
}

interface TemplateSettingsDialogProps {
  globalDefaults?: PageSeo
  templateDefaults?: PageSeo
  page: Page
  pages: Page[]
  onCancel: () => void
  onSave: (payload: TemplateSettingsPayload) => void
}

function fallbackCollections(t: TFunction): DataTable[] {
  return [{
    id: 'posts',
    name: t('shared.templateSettings.fallbackPostsName'),
    slug: 'posts',
    kind: 'postType',
    routeBase: '/posts',
    singularLabel: t('shared.templateSettings.fallbackPostsSingular'),
    pluralLabel: t('shared.templateSettings.fallbackPostsName'),
    primaryFieldId: 'title',
    system: false,
    fields: [],
    createdByUserId: null,
    updatedByUserId: null,
    createdAt: '',
    updatedAt: '',
  }]
}

const FORM_ID = 'template-settings-form'

const TARGET_KIND_OPTIONS: Array<{ value: TemplateTarget['kind']; labelKey: TranslationKey }> = [
  { value: 'everywhere', labelKey: 'shared.templateSettings.targetEverywhere' },
  { value: 'postTypes', labelKey: 'shared.templateSettings.targetPostTypes' },
  { value: 'notFound', labelKey: 'shared.templateSettings.targetNotFound' },
]

export function TemplateSettingsDialog({
  page,
  pages,
  globalDefaults,
  templateDefaults,
  onCancel,
  onSave,
}: TemplateSettingsDialogProps) {
  const t = useT()
  const targetKindOptions = TARGET_KIND_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
  }))
  const initialTarget = page.template?.target
  const [title, setTitle] = useState(page.title)
  const [slug, setSlug] = useState(page.slug)
  const [targetKind, setTargetKind] = useState<TemplateTarget['kind']>(initialTarget?.kind ?? 'everywhere')
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(
    initialTarget?.kind === 'postTypes' ? initialTarget.tableSlugs : [],
  )
  const [priority, setPriority] = useState(String(page.template?.priority ?? 100))
  const [seo, setSeo] = useState<PageSeo>(page.seo ?? {})
  const [tab, setTab] = useState<SettingsTab>('template')
  // A postTypes template renders an entry at a public URL — only tables with a
  // non-empty `routeBase` are routable and can be a template source (both
  // `postType` and `data` kinds qualify). Falls back to a synthetic Posts table
  // when the load fails or returns nothing routable.
  const { data: loadedCollections } = useAsyncResource(
    async () => {
      const allTables = await listCmsDataTables()
      return allTables.filter((table) => table.routeBase.trim() !== '')
    },
    [],
    { swallowErrors: true },
  )
  const collections: DataTable[] = loadedCollections && loadedCollections.length > 0
    ? loadedCollections
    : fallbackCollections(t)
  const inputRef = useRef<HTMLInputElement>(null)
  const nameInputId = useId()
  const slugInputId = useId()
  const targetSelectId = useId()
  const priorityInputId = useId()

  const trimmedTitle = title.trim()
  const normalizedSlug = normalizePageSlug(slug)
  const priorityNumber = Number(priority)
  const slugValidation = pageSlugError(normalizedSlug) || pageSlugDuplicateError(normalizedSlug, pages, page.id)
  const priorityInvalid = !Number.isFinite(priorityNumber)
  const postTypesEmpty = targetKind === 'postTypes' && selectedSlugs.length === 0

  const seoNote = t(SEO_NOTES[targetKind])
  const seoProblem = pageSeoProblem(seo)

  const saveDisabled = !trimmedTitle
    || Boolean(slugValidation)
    || priorityInvalid
    || postTypesEmpty
    || Boolean(seoProblem)

  useEffect(() => {
    requestAnimationFrame(() => inputRef.current?.select())
  }, [])

  function toggleSlug(slugValue: string, checked: boolean) {
    setSelectedSlugs((prev) =>
      checked ? [...prev, slugValue] : prev.filter((s) => s !== slugValue),
    )
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (saveDisabled) return

    const target: TemplateTarget = targetKind === 'postTypes'
      ? { kind: 'postTypes', tableSlugs: selectedSlugs }
      : { kind: targetKind }

    onSave({
      title: trimmedTitle,
      slug: normalizedSlug,
      template: {
        enabled: true,
        target,
        priority: priorityNumber,
      },
      seo: parsePageSeo(seo),
    })
  }

  return (
    <Dialog
      open
      onClose={onCancel}
      title={t('shared.templateSettings.title')}
      size="xl"
      initialFocusRef={inputRef}
      footer={
        <>
          {seoProblem && <p role="alert" className={dialogStyles.errorText}>{seoProblem}</p>}
          <Button variant="secondary" size="sm" type="button" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            type="submit"
            form={FORM_ID}
            disabled={saveDisabled}
          >
            {t('common.save')}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} className={dialogStyles.form} onSubmit={handleSubmit}>
        <Tabs value={tab} onChange={setTab}>
          <TabList ariaLabel={t('shared.templateSettings.sectionsAria')}>
            <Tab value="template"><LayoutSolidIcon size={14} aria-hidden="true" />{t('shared.templateSettings.tabTemplate')}</Tab>
            <PageSeoTabs />
          </TabList>
          <TabPanel value="template" keepMounted>
            <div className={dialogStyles.form}>
              <div className={dialogStyles.field}>
                <label htmlFor={nameInputId} className={dialogStyles.label}>{t('shared.fields.name')}</label>
                <Input
                  id={nameInputId}
                  ref={inputRef}
                  fieldSize="sm"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>

              <div className={dialogStyles.field}>
                <label htmlFor={slugInputId} className={dialogStyles.label}>{t('shared.fields.slug')}</label>
                <Input
                  id={slugInputId}
                  fieldSize="sm"
                  value={slug}
                  onChange={(event) => setSlug(normalizePageSlug(event.target.value))}
                  autoComplete="off"
                  spellCheck={false}
                  invalid={Boolean(slugValidation)}
                />
                {slugValidation && (
                  <p role="alert" className={dialogStyles.errorText}>{slugValidation}</p>
                )}
              </div>

              <div className={dialogStyles.field}>
                <label htmlFor={targetSelectId} className={dialogStyles.label}>{t('shared.templateSettings.appliesTo')}</label>
                <Select
                  id={targetSelectId}
                  aria-label={t('shared.templateSettings.appliesTo')}
                  fieldSize="sm"
                  value={targetKind}
                  onChange={(event) => setTargetKind(event.target.value as TemplateTarget['kind'])}
                  options={targetKindOptions}
                />
              </div>

              {targetKind === 'postTypes' && (
                <div className={dialogStyles.field}>
                  <span className={dialogStyles.label}>{t('shared.templateSettings.postTypes')}</span>
                  {collections.map((collection) => (
                    <label key={collection.slug} className={dialogStyles.checkboxRow}>
                      <Checkbox
                        checked={selectedSlugs.includes(collection.slug)}
                        onCheckedChange={(checked) => toggleSlug(collection.slug, checked)}
                        aria-label={collection.pluralLabel || collection.name}
                      />
                      {collection.pluralLabel || collection.name}
                    </label>
                  ))}
                  {postTypesEmpty && (
                    <p role="alert" className={dialogStyles.errorText}>{t('shared.templateSettings.selectPostType')}</p>
                  )}
                </div>
              )}

              <div className={dialogStyles.field}>
                <label htmlFor={priorityInputId} className={dialogStyles.label}>{t('shared.fields.priority')}</label>
                <Input
                  id={priorityInputId}
                  aria-label={t('shared.fields.priority')}
                  fieldSize="sm"
                  type="number"
                  value={priority}
                  onChange={(event) => setPriority(event.target.value)}
                  invalid={priorityInvalid}
                />
              </div>
            </div>
          </TabPanel>
          <PageSeoTabPanels inherited={targetKind === 'everywhere' ? globalDefaults : templateDefaults} value={seo} onChange={setSeo} pageTitle={trimmedTitle || page.title} note={seoNote} />
        </Tabs>
      </form>
    </Dialog>
  )
}
