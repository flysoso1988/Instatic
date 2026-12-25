import { useId, useState, type ReactNode } from 'react'
import { memberFormAction } from '@core/members'
import { Button } from '@ui/components/Button'
import { ControlRow } from '@ui/components/ControlRow'
import { Dialog } from '@ui/components/Dialog'
import { Input } from '@ui/components/Input'
import { Select } from '@ui/components/Select'
import { DatabaseSolidIcon } from 'pixel-art-icons/icons/database-solid'
import { FileTextSolidIcon } from 'pixel-art-icons/icons/file-text-solid'
import { MailSolidIcon } from 'pixel-art-icons/icons/mail-solid'
import { SlidersHorizontalIcon } from 'pixel-art-icons/icons/sliders-horizontal'
import type { FormContextSummary } from './formSettingsAnalysis'
import { t as translateNow, useT, type TranslationKey } from '@admin/i18n'
import styles from './FormConfiguration.module.css'

const SECTIONS = [
  { id: 'destination', nameKey: 'site.properties.formConfig.sections.destination', icon: DatabaseSolidIcon },
  { id: 'after', nameKey: 'site.properties.formConfig.sections.afterSubmission', icon: MailSolidIcon },
  { id: 'advanced', nameKey: 'site.properties.formConfig.sections.advanced', icon: SlidersHorizontalIcon },
] as const

const MODES = [
  {
    value: 'cms',
    labelKey: 'site.properties.formConfig.modes.cms.label',
    descriptionKey: 'site.properties.formConfig.modes.cms.description',
  },
  {
    value: 'member',
    labelKey: 'site.properties.formConfig.modes.member.label',
    descriptionKey: 'site.properties.formConfig.modes.member.description',
  },
  {
    value: 'custom',
    labelKey: 'site.properties.formConfig.modes.custom.label',
    descriptionKey: 'site.properties.formConfig.modes.custom.description',
  },
] as const

const PREVIEWS: ReadonlyArray<{ value: 'default' | 'submitting' | 'success' | 'error'; labelKey: TranslationKey }> = [
  { value: 'default', labelKey: 'site.properties.formConfig.previews.default' },
  { value: 'submitting', labelKey: 'site.properties.formConfig.previews.submitting' },
  { value: 'success', labelKey: 'site.properties.formConfig.previews.success' },
  { value: 'error', labelKey: 'site.properties.formConfig.previews.error' },
]

type Section = (typeof SECTIONS)[number]['id']
type PreviewState = (typeof PREVIEWS)[number]['value']

interface Props {
  form: FormContextSummary
  tableName?: string
  tableLoading: boolean
  resolvedProps: Record<string, unknown>
  controls: Record<string, ReactNode>
  onModeChange: (mode: FormContextSummary['mode']) => void
  identity: ReactNode
  children: ReactNode
  previewState: PreviewState
  onPreviewStateChange: (state: PreviewState) => void
}

function destinationSummary({ form, tableName, tableLoading, resolvedProps }: Props): string {
  if (form.mode === 'member') {
    return memberFormAction(form.memberAction)?.label
      ?? translateNow('site.properties.formConfig.modes.member.label')
  }
  if (form.mode === 'custom') {
    return String(resolvedProps.action || translateNow('site.properties.formConfig.currentPage'))
  }
  if (tableName) return translateNow('site.properties.formConfig.cmsTable', { table: tableName })
  if (!form.targetTableId) return translateNow('site.properties.formConfig.chooseTable')
  return tableLoading
    ? translateNow('site.properties.formConfig.loadingTable')
    : translateNow('site.properties.formConfig.tableUnavailable')
}

export function FormConfiguration(props: Props) {
  const t = useT()
  const { form, resolvedProps, controls, previewState, onPreviewStateChange } = props
  const [section, setSection] = useState<Section | null>(null)
  const modeGroup = useId()
  const previewId = useId()
  const custom = form.mode === 'custom'
  const response = custom
    ? t('site.properties.formConfig.handledByDestination')
    : resolvedProps.successBehavior === 'redirect'
      ? t('site.properties.formConfig.redirectToPage')
      : t('site.properties.formConfig.thankYou')

  return (
    <>
      <dl className={styles.summary}>
        <div><dt>{t(SECTIONS[0].nameKey)}</dt><dd>{destinationSummary(props)}</dd></div>
        <div><dt>{t(SECTIONS[1].nameKey)}</dt><dd>{response}</dd></div>
      </dl>
      <Button size="sm" variant="secondary" fullWidth onClick={() => setSection('destination')}>
        <SlidersHorizontalIcon size={14} /> {t('site.properties.formConfig.editSettings')}
      </Button>
      <div className={styles.preview}>
        <ControlRow propKey="form-preview-state" inputId={previewId} label={t('site.properties.formConfig.canvasPreview')} layout="stacked">
          <Select id={previewId} fieldSize="sm" value={previewState}
            options={PREVIEWS.map((preview) => ({ value: preview.value, label: t(preview.labelKey) }))}
            onChange={(event) => {
              const state = PREVIEWS.find(({ value }) => value === event.target.value)
              if (state) onPreviewStateChange(state.value)
            }}
          />
        </ControlRow>
      </div>
      {section && (
        <Dialog open onClose={() => setSection(null)} size="2xl" ariaLabel={t('site.properties.formConfig.title')}
          className={styles.dialog} bodyClassName={styles.dialogBody}
          title={<span className={styles.title}><FileTextSolidIcon size={18} />{t('site.properties.formConfig.title')} <code>{form.formId}</code></span>}
          footer={<Button variant="primary" onClick={() => setSection(null)}>{t('common.done')}</Button>}
        >
          <div className={styles.layout}>
            <nav className={styles.navigation} aria-label={t('site.properties.formConfig.sectionsAria')}>
              {SECTIONS.map(({ id, nameKey, icon: Icon }) => (
                <Button key={id} variant={section === id ? 'secondary' : 'ghost'} size="md"
                  align="start" aria-current={section === id ? 'true' : undefined} onClick={() => setSection(id)}>
                  <Icon size={16} />{t(nameKey)}
                </Button>
              ))}
            </nav>
            <section className={styles.content}>
              {section === 'destination' && (
                <>
                  <h3 id={modeGroup}>{t('site.properties.formConfig.question')}</h3>
                  <div role="radiogroup" aria-labelledby={modeGroup}>
                    {MODES.map(({ value, labelKey, descriptionKey }) => (
                      <div key={value} className={styles.choice}>
                        <label className={styles.choiceLabel}>
                          <Input type="radio" name={modeGroup} value={value} checked={form.mode === value}
                            aria-label={t(labelKey)} aria-describedby={`${modeGroup}-${value}`} onChange={() => props.onModeChange(value)} />
                          <span><strong>{t(labelKey)}</strong><small id={`${modeGroup}-${value}`}>{t(descriptionKey)}</small></span>
                        </label>
                        {form.mode === value && (
                          <div className={styles.detail}>
                            {props.children}
                            {custom && <>{controls.action}{controls.method}</>}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
              {section === 'after' && (
                <>
                  <h3>{t('site.properties.formConfig.sections.afterSubmission')}</h3>
                  {custom
                    ? <p>{t('site.properties.formConfig.customDestinationNote')}</p>
                    : <>{controls.successBehavior}{controls.successMessage}{controls.redirectUrl}</>}
                </>
              )}
              {section === 'advanced' && (
                <>
                  <h3>{t('site.properties.formConfig.sections.advanced')}</h3>
                  {props.identity}
                  {form.mode === 'cms' && (
                    <><h4>{t('site.properties.formConfig.spamProtection')}</h4>{controls.honeypotName}{controls.minSubmitSeconds}</>
                  )}
                </>
              )}
            </section>
          </div>
        </Dialog>
      )}
    </>
  )
}
