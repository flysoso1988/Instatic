/**
 * SiteStylesheetRows — the stylesheets no imported page links, in the Review
 * step's Style rules pane. Each one imports as a site-wide stylesheet file
 * (it has no page cascade to convert into), so the row says where it lands
 * and one switch leaves it out.
 */

import { Switch } from '@ui/components/Switch'
import { FileTextSolidIcon } from 'pixel-art-icons/icons/file-text-solid'
import type { ImportPlan } from '@core/siteImport'
import { isSiteWideStylesheet } from '../shared/importPlanning'
import { useT } from '@admin/i18n'
import styles from './AnalyzeStep.module.css'

interface SiteStylesheetRowsProps {
  plan: ImportPlan
  /** Stylesheet-file paths currently selected for import. */
  stylesheetsIncluded: ReadonlySet<string>
  onToggleStylesheet: (path: string) => void
}

export function SiteStylesheetRows({ plan, stylesheetsIncluded, onToggleStylesheet }: SiteStylesheetRowsProps) {
  const t = useT()
  const sheets = plan.stylesheets.filter(isSiteWideStylesheet)
  if (sheets.length === 0) return null
  const hasPages = plan.pages.length > 0

  return (
    <section className={styles.modeRows} aria-label={t('site.import.siteStylesheets.sectionLabel')}>
      <p className={styles.rowsLabel}>
        {hasPages
          ? t('site.import.siteStylesheets.sectionLabelUnlinked')
          : t('site.import.siteStylesheets.sectionLabel')}
      </p>
      {sheets.map((sheet) => {
        const on = stylesheetsIncluded.has(sheet.path)
        return (
          <div key={sheet.path} className={styles.listRow} data-off={on ? undefined : 'true'}>
            <span className={styles.listIcon}>
              <FileTextSolidIcon size={14} />
            </span>
            <div className={styles.info}>
              <span className={styles.title}>{sheet.path}</span>
              <span className={styles.meta}>
                {on
                  ? t('site.import.siteStylesheets.included')
                  : t('site.import.siteStylesheets.excluded')}
              </span>
            </div>
            <Switch
              checked={on}
              switchSize="sm"
              onCheckedChange={() => onToggleStylesheet(sheet.path)}
              aria-label={t('site.import.siteStylesheets.importAria', { path: sheet.path })}
            />
          </div>
        )
      })}
    </section>
  )
}
