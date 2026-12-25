/**
 * StylesheetModeRows — the per-stylesheet import-mode picker at the top of
 * the Review step's Style rules pane. One row per top-level linked sheet:
 * convert to editable style rules (default) or keep as a page-scoped
 * stylesheet file. Kept sheets get an include checkbox; converted sheets are
 * toggled through their rule groups below.
 */

import { Checkbox } from '@ui/components/Checkbox'
import { Select } from '@ui/components/Select'
import { FileTextSolidIcon } from 'pixel-art-icons/icons/file-text-solid'
import type { ImportPlan, StylesheetImportMode } from '@core/siteImport'
import { useT } from '@admin/i18n'
import styles from './AnalyzeStep.module.css'

interface StylesheetModeRowsProps {
  plan: ImportPlan
  /** Kept-stylesheet paths currently selected for import. */
  stylesheetsIncluded: ReadonlySet<string>
  busy: boolean
  onToggleStylesheet: (path: string) => void
  onStylesheetModeChange: (path: string, mode: StylesheetImportMode) => void
}

export function StylesheetModeRows({
  plan,
  stylesheetsIncluded,
  busy,
  onToggleStylesheet,
  onStylesheetModeChange,
}: StylesheetModeRowsProps) {
  const t = useT()
  if (plan.linkedStylesheets.length === 0) return null

  return (
    <div className={styles.modeRows}>
      {plan.linkedStylesheets.map((sheet) => {
        const kept = sheet.mode === 'file'
        const keptEntry = kept ? plan.stylesheets.find((s) => s.path === sheet.path) : undefined
        const on = !kept || stylesheetsIncluded.has(sheet.path)
        const pageCount = keptEntry?.pageSources.length ?? sheet.pageSources.length
        return (
          <div key={sheet.path} className={styles.pageRow} data-off={on ? undefined : 'true'}>
            {kept ? (
              <Checkbox
                checked={on}
                boxSize="sm"
                onCheckedChange={() => onToggleStylesheet(sheet.path)}
                aria-label={t('site.import.stylesheetModes.includeAria', { path: sheet.path })}
              />
            ) : (
              <span className={styles.fileBadge} aria-hidden="true">
                <FileTextSolidIcon size={14} />
              </span>
            )}
            <div className={styles.info}>
              <span className={styles.title}>{sheet.path}</span>
              <span className={styles.meta}>
                {kept
                  ? t('site.import.stylesheetModes.importedAsFile', { count: pageCount })
                  : t('site.import.stylesheetModes.convertedRules', { count: sheet.pageSources.length })}
              </span>
            </div>
            <Select
              value={sheet.mode}
              disabled={busy}
              aria-label={t('site.import.stylesheetModes.modeAria', { path: sheet.path })}
              options={[
                { value: 'convert', label: t('site.import.stylesheetModes.modeConvert') },
                { value: 'file', label: t('site.import.stylesheetModes.modeFile') },
              ]}
              onChange={(e) =>
                onStylesheetModeChange(sheet.path, e.target.value === 'file' ? 'file' : 'convert')}
            />
          </div>
        )
      })}
    </div>
  )
}
