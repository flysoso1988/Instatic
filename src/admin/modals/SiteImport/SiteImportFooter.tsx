import { Button } from '@ui/components/Button'
import { useT } from '@admin/i18n'
import type { ImportResult as CmsImportResult } from '@core/data/bundleSchema'
import type { ImportPlan } from '@core/siteImport'
import { selectedImportCount, type ImportSelection } from './shared/importPlanning'
import type { RunProgress } from './shared/importProgress'
import type { CmsBundleState } from './shared/useCmsBundleImport'
import {
  selectedCmsMediaCount,
  selectedCmsRowCount,
} from './shared/cmsBundleFlow'
import styles from './SiteImportModal.module.css'

type Step = 'drop' | 'analyze' | 'conflicts' | 'run'

interface SiteImportFooterProps {
  step: Step
  cmsBundleState: CmsBundleState | null
  plan: ImportPlan | null
  selection: ImportSelection | null
  runProgress: RunProgress
  cmsResult: CmsImportResult | null
  logOpen: boolean
  siteName: string
  cmsCanImport: boolean
  cmsImportButtonLabel: string
  onBack: () => void
  onClose: () => void
  onAnalyzeNext: () => void
  onCmsAnalyzeNext: () => void
  onConflictsImport: () => void
  /** Class rename targets on the Conflicts step that must be fixed before importing. */
  classNameProblemCount: number
  onRunCancel: () => void
  onToggleLog: () => void
  onOpenSite: () => void
}

export function SiteImportFooter({
  step,
  cmsBundleState,
  plan,
  selection,
  runProgress,
  cmsResult,
  logOpen,
  siteName,
  cmsCanImport,
  cmsImportButtonLabel,
  onBack,
  onClose,
  onAnalyzeNext,
  onCmsAnalyzeNext,
  onConflictsImport,
  classNameProblemCount,
  onRunCancel,
  onToggleLog,
  onOpenSite,
}: SiteImportFooterProps) {
  const t = useT()
  if (step === 'drop') return null

  if (step === 'analyze') {
    if (cmsBundleState) {
      const rowCount = selectedCmsRowCount(cmsBundleState.selection, cmsBundleState.bundle)
      const mediaCount = selectedCmsMediaCount(cmsBundleState.selection, cmsBundleState.bundle.media?.length ?? 0)
      return (
        <>
          <span className={styles.footNote}>
            {[
              t('site.import.footer.rowsCount', { count: rowCount }),
              t('site.import.footer.mediaSelected', { count: mediaCount }),
            ].join(' · ')}
          </span>
          <Button
            variant="secondary"
            type="button"
            disabled={cmsBundleState.importing}
            onClick={onBack}
          >
            {t('site.import.footer.back')}
          </Button>
          <Button
            variant={cmsBundleState.strategy === 'replace' ? 'destructive' : 'primary'}
            type="button"
            disabled={!cmsCanImport}
            onClick={onCmsAnalyzeNext}
          >
            {cmsImportButtonLabel}
          </Button>
        </>
      )
    }

    const pageCount = selection ? selection.pagesIncluded.size : 0
    const ruleCount = selection ? selection.styleRulesIncluded.size : 0
    const mediaCount = selection ? selection.assetsIncluded.size : 0
    const sheetCount = selection ? selection.stylesheetsIncluded.size : 0
    // An import needs no page: stylesheets, rules, media or fonts alone are valid.
    const nothingSelected = !plan || !selection || selectedImportCount(plan, selection) === 0
    return (
      <>
        <span className={styles.footNote}>
          {nothingSelected
            ? t('site.import.footer.nothingSelected')
            : [
                t('site.import.footer.pagesCount', { count: pageCount }),
                t('site.import.footer.rulesCount', { count: ruleCount }),
                ...(sheetCount > 0
                  ? [t('site.import.footer.stylesheetsCount', { count: sheetCount })]
                  : []),
                t('site.import.footer.mediaSelected', { count: mediaCount }),
              ].join(' · ')}
        </span>
        <Button variant="secondary" type="button" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button
          variant="primary"
          type="button"
          disabled={nothingSelected}
          onClick={onAnalyzeNext}
        >
          {t('site.import.footer.continue')}
        </Button>
      </>
    )
  }

  if (step === 'conflicts') {
    return (
      <>
        <Button variant="secondary" type="button" onClick={onBack}>
          {t('site.import.footer.backArrow')}
        </Button>
        {classNameProblemCount > 0 && (
          <span className={styles.footNote}>
            {classNameProblemCount === 1
              ? t('site.import.footer.fixSingleClass')
              : t('site.import.footer.fixMultipleClasses', { count: classNameProblemCount })}
          </span>
        )}
        <Button
          variant="primary"
          type="button"
          onClick={onConflictsImport}
          disabled={classNameProblemCount > 0}
        >
          {t('site.import.footer.importButton')}
        </Button>
      </>
    )
  }

  if (step === 'run') {
    const phase = runProgress.phase

    if (phase === 'done') {
      const cmsDone = cmsResult !== null
      return (
        <>
          <span className={styles.footNote}>
            <strong>{siteName}</strong> {t('site.import.footer.isReady')}
          </span>
          {!cmsDone && (
            <Button variant="ghost" type="button" onClick={onToggleLog}>
              {logOpen ? t('site.import.footer.hideLog') : t('site.import.footer.viewLog')}
            </Button>
          )}
          <Button variant="primary" type="button" onClick={onOpenSite}>
            {cmsDone ? t('common.close') : t('site.import.footer.openSite')}
          </Button>
        </>
      )
    }

    if (phase === 'failed') {
      return (
        <>
          <span className={styles.footNote}>{t('site.import.footer.failed')}</span>
          <Button variant="secondary" type="button" onClick={onClose}>
            {t('common.close')}
          </Button>
        </>
      )
    }

    const canCancel = phase === 'uploading' || phase === 'idle'
    return (
      <>
        <span className={styles.footNote}>{t('site.import.footer.keepWindowOpen')}</span>
        <Button
          variant="secondary"
          type="button"
          disabled={!canCancel}
          onClick={onRunCancel}
        >
          {t('common.cancel')}
        </Button>
      </>
    )
  }

  return null
}
