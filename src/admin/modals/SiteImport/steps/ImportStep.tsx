/**
 * ImportStep — the Import stage of the Super Import wizard.
 *
 * Replaces the old terminal-style upload log with a calm, determinate progress
 * surface built in the same vocabulary as the Review step: the shared
 * `ImportStepper`, categorical accent identity, and the achromatic shell.
 *
 * Three states, all driven by the real import pipeline (see SiteImportModal):
 *   running   — a headline activity (phase verb + N of M), a determinate bar
 *               with a travelling shimmer, a one-line current-item ticker, and a
 *               per-category breakdown mirroring the Review navigator.
 *   complete  — a success mark + summary, with every category shown as done.
 *               A category that fell short of its planned total (media
 *               uploads that failed) stays visibly partial — `22 / 30`, a
 *               warning mark, and a line saying how many failed — instead
 *               of collapsing to `22 / 22` (#412).
 *   failed    — an inline error surface (failures are also surfaced via toast).
 *
 * Media (asset uploads) is the only genuinely incremental phase — every other
 * category is added in one atomic commit, so it flips pending → done together
 * once the commit lands. Media therefore naturally dominates the bar.
 */
import { type CSSProperties } from 'react'
import type { RailAccent } from '@ui/railAccent'
import { FileTextSolidIcon } from 'pixel-art-icons/icons/file-text-solid'
import { BracesIcon } from 'pixel-art-icons/icons/braces'
import { ImageSolidIcon } from 'pixel-art-icons/icons/image-solid'
import { PaintBucketSolidIcon } from 'pixel-art-icons/icons/paint-bucket-solid'
import { HeadingIcon } from 'pixel-art-icons/icons/heading'
import { CodeIcon } from 'pixel-art-icons/icons/code'
import { CheckIcon } from 'pixel-art-icons/icons/check'
import { WarningDiamondSolidIcon } from 'pixel-art-icons/icons/warning-diamond-solid'
import type { ImportResult } from '@core/siteImport'
import type { ImportResult as CmsImportResult } from '@core/data/bundleSchema'
import { useT, t as translateNow, type TranslationKey } from '@admin/i18n'
import { ImportStepper } from '../shared/ImportStepper'
import { withSiteImportCategoryTints } from '../shared/importCategoryAccent'
import {
  rankWarning,
  type CategoryCount,
  type ImportCategoryId,
  type RunProgress,
} from '../shared/importProgress'
import styles from './ImportStep.module.css'

// ---------------------------------------------------------------------------
// Category config — order + identity mirror the Review navigator
// ---------------------------------------------------------------------------

interface CategoryConfig {
  id: ImportCategoryId
  labelKey: TranslationKey
  accent: RailAccent
  tint: string
  unitKey: TranslationKey
  verbKey: TranslationKey
  Icon: typeof FileTextSolidIcon
}

type BaseCategoryConfig = Omit<CategoryConfig, 'accent' | 'tint'>

const CATEGORIES: CategoryConfig[] = withSiteImportCategoryTints<BaseCategoryConfig>([
  {
    id: 'pages',
    labelKey: 'site.import.analyze.categories.pages',
    unitKey: 'site.import.step.units.pages',
    verbKey: 'site.import.step.verbs.buildingPages',
    Icon: FileTextSolidIcon,
  },
  {
    id: 'styles',
    labelKey: 'site.import.analyze.categories.styles',
    unitKey: 'site.import.step.units.rules',
    verbKey: 'site.import.step.verbs.applyingStyleRules',
    Icon: BracesIcon,
  },
  {
    id: 'media',
    labelKey: 'site.import.analyze.categories.media',
    unitKey: 'site.import.step.units.files',
    verbKey: 'site.import.step.verbs.uploadingMedia',
    Icon: ImageSolidIcon,
  },
  {
    id: 'colors',
    labelKey: 'site.import.analyze.categories.colors',
    unitKey: 'site.import.step.units.tokens',
    verbKey: 'site.import.step.verbs.creatingColorTokens',
    Icon: PaintBucketSolidIcon,
  },
  {
    id: 'fonts',
    labelKey: 'site.import.analyze.categories.fonts',
    unitKey: 'site.import.step.units.fonts',
    verbKey: 'site.import.step.verbs.embeddingFonts',
    Icon: HeadingIcon,
  },
  {
    id: 'scripts',
    labelKey: 'site.import.analyze.categories.scripts',
    unitKey: 'site.import.step.units.files',
    verbKey: 'site.import.step.verbs.attachingScripts',
    Icon: CodeIcon,
  },
])

const CMS_CATEGORIES: CategoryConfig[] = withSiteImportCategoryTints<BaseCategoryConfig>([
  {
    id: 'site',
    labelKey: 'site.import.step.categories.themeSettings',
    unitKey: 'site.import.step.units.shell',
    verbKey: 'site.import.step.verbs.applyingSiteShell',
    Icon: PaintBucketSolidIcon,
  },
  {
    id: 'rows',
    labelKey: 'site.import.step.categories.rows',
    unitKey: 'site.import.step.units.rows',
    verbKey: 'site.import.step.verbs.importingRows',
    Icon: FileTextSolidIcon,
  },
  {
    id: 'media',
    labelKey: 'site.import.analyze.categories.media',
    unitKey: 'site.import.step.units.files',
    verbKey: 'site.import.step.verbs.streamingMedia',
    Icon: ImageSolidIcon,
  },
  {
    id: 'mediaFolders',
    labelKey: 'site.import.step.categories.mediaFolders',
    unitKey: 'site.import.step.units.folders',
    verbKey: 'site.import.step.verbs.restoringFolders',
    Icon: HeadingIcon,
  },
  {
    id: 'redirects',
    labelKey: 'site.import.step.categories.redirects',
    unitKey: 'site.import.step.units.redirects',
    verbKey: 'site.import.step.verbs.restoringRedirects',
    Icon: CodeIcon,
  },
])

/** `partial`: the run finished but this category fell short of its planned total. */
type RowState = 'pending' | 'active' | 'done' | 'partial'

interface ImportStepProps {
  progress: RunProgress
  siteName: string
  result: ImportResult | null
  cmsResult?: CmsImportResult | null
  mode?: 'static' | 'cms'
  droppedAtRules: number
  /** When true, the complete state additionally reveals the import-log details. */
  logOpen: boolean
}

export function ImportStep({
  progress,
  siteName,
  result,
  cmsResult = null,
  mode = 'static',
  droppedAtRules,
  logOpen,
}: ImportStepProps) {
  const t = useT()
  const { phase, categories, currentItem } = progress
  const configs = mode === 'cms' ? CMS_CATEGORIES : CATEGORIES
  const done = phase === 'done'
  const failed = phase === 'failed'

  const media = categoryCount(categories, 'media')
  const uploadFrac = media.total > 0 ? media.done / media.total : 1
  // Reserve the final slice for the atomic commit so the bar doesn't sit at
  // 100% while pages/rules/tokens are still being written.
  const pct = done ? 100 : Math.min(99, Math.round(uploadFrac * 92))

  function rowState(id: string, c: CategoryCount): RowState {
    if (done) return c.done < c.total ? 'partial' : 'done'
    if (c.total === 0) return 'done' // nothing to import in this category
    if (id === 'media') {
      if (c.done >= c.total) return 'done'
      return phase === 'uploading' ? 'active' : 'pending'
    }
    // Non-media categories commit atomically at the end.
    return phase === 'applying' ? 'active' : 'pending'
  }

  // Headline activity: media while uploading; otherwise the first category that
  // still has work (only briefly visible — the commit is atomic).
  const activeCfg =
    phase === 'uploading' && media.total > 0 && media.done < media.total
      ? configs.find((c) => c.id === 'media')!
      : configs.find((c) => categoryCount(categories, c.id).total > 0) ?? configs[0]
  const activeCount = categoryCount(categories, activeCfg.id)

  return (
    <div className={styles.step}>
      <ImportStepper current="import" allDone={done} />

      <div className={styles.body}>
        {failed ? (
          <div className={styles.failed} role="alert">
            <span className={styles.failedMark}>
              <WarningDiamondSolidIcon size={26} />
            </span>
            <h3 className={styles.failedTitle}>{t('site.import.step.failedTitle')}</h3>
            <p className={styles.failedSub}>
              {progress.errorMessage ?? t('site.import.step.failedFallback')}
            </p>
          </div>
        ) : done ? (
          <div className={styles.doneHead}>
            <span className={styles.doneMark} data-partial={media.done < media.total ? 'true' : undefined}>
              {media.done < media.total ? <WarningDiamondSolidIcon size={26} /> : <CheckIcon size={28} />}
            </span>
            <h3 className={styles.doneTitle}>{t('site.import.step.doneTitle', { siteName })}</h3>
            {mode === 'cms' && cmsResult && <p className={styles.doneSub}>{cmsSummaryLine(cmsResult)}</p>}
            {mode === 'cms' && cmsResult && cmsResult.rowsImportedAsDraft > 0 && (
              <p className={styles.doneWarn} role="status">
                {importedAsDraftNote(cmsResult.rowsImportedAsDraft)}
              </p>
            )}
            {mode !== 'cms' && result && <p className={styles.doneSub}>{summaryLine(result, media)}</p>}
            {mode !== 'cms' && media.done < media.total && (
              <p className={styles.doneWarn} role="status">
                {t('site.import.step.mediaFailedWarning', {
                  failed: media.total - media.done,
                  total: media.total,
                })}
              </p>
            )}
          </div>
        ) : (
          <div className={styles.summary} role="status" aria-live="polite">
            <div className={styles.summaryTop}>
              <div className={styles.activity}>
                <span className={styles.activityIcon}>
                  <activeCfg.Icon size={15} />
                </span>
                <span className={styles.activityText}>
                  <span className={styles.activityTitle}>{t(activeCfg.verbKey)}</span>
                  <span className={styles.activitySub}>
                    {t('site.import.step.activitySub', {
                      done: activeCount.done,
                      total: activeCount.total,
                      unit: t(activeCfg.unitKey),
                    })}
                  </span>
                </span>
              </div>
              <span className={styles.percent}>{pct}%</span>
            </div>
            <div className={styles.bar} data-active="true">
              <div className={styles.barFill} style={{ width: `${pct}%` }} />
            </div>
            <div className={styles.current}>
              <span className={styles.currentFile}>{currentItem}</span>
              <span className={styles.currentCaret} />
            </div>
          </div>
        )}

        {!failed && (
          <>
            <p className={styles.catsLabel}>
              {done ? t('site.import.step.catsLabelDone') : t('site.import.step.catsLabelProgress')}
            </p>
            <div className={styles.cats}>
              {configs.map((cfg) => {
                const c = categoryCount(categories, cfg.id)
                const state = rowState(cfg.id, c)
                const local = state === 'done' ? 1 : c.total > 0 && (state === 'partial' || cfg.id === 'media') ? c.done / c.total : 0
                const countText =
                  state === 'done'
                    ? `${c.total} / ${c.total}`
                    : state === 'partial' || (state === 'active' && cfg.id === 'media')
                      ? `${c.done} / ${c.total}`
                      : `0 / ${c.total}`
                return (
                  <div
                    key={cfg.id}
                    className={styles.cat}
                    data-state={state}
                    data-accent={cfg.accent}
                    data-testid={`site-import-category-${cfg.id}`}
                    style={{ '--cat-tint': cfg.tint, '--cat-p': local } as CSSProperties}
                  >
                    <span className={styles.catIcon}>
                      <cfg.Icon size={15} />
                    </span>
                    <span className={styles.catName}>
                      <span className={styles.catTitle}>{t(cfg.labelKey)}</span>
                      <span className={styles.catMeta}>
                        {t('site.import.step.unitCount', {
                          count: c.total,
                          unit: t(cfg.unitKey),
                        })}
                      </span>
                    </span>
                    <span className={styles.catCount}>{countText}</span>
                    <span className={styles.catStatus}>
                      {state === 'done' ? (
                        <span className={styles.check}>
                          <CheckIcon size={13} />
                        </span>
                      ) : state === 'partial' ? (
                        <span className={styles.partialMark}>
                          <WarningDiamondSolidIcon size={13} />
                        </span>
                      ) : state === 'active' ? (
                        <span className={styles.spinner} />
                      ) : (
                        <span className={styles.dotPending} />
                      )}
                    </span>
                  </div>
                )
              })}
            </div>
          </>
        )}

        {mode === 'static' && logOpen && done && result && (
          <ImportLog result={result} media={media} droppedAtRules={droppedAtRules} />
        )}
        {mode === 'cms' && logOpen && done && cmsResult && (
          <CmsImportLog result={cmsResult} />
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Import log — revealed on demand from the complete state
// ---------------------------------------------------------------------------

function ImportLog({
  result,
  media,
  droppedAtRules,
}: {
  result: ImportResult
  media: CategoryCount
  droppedAtRules: number
}) {
  const counts: string[] = [
    translateNow('site.import.step.log.pagesImported', { count: result.pages.length }),
    translateNow('site.import.step.log.styleRulesImported', { count: result.styleRules.length }),
    media.done < media.total
      ? translateNow('site.import.step.log.mediaUploadedProgress', {
          count: media.total,
          done: media.done,
        })
      : translateNow('site.import.step.log.mediaAssetsUploaded', { count: result.assets.length }),
  ]
  if (result.colors.length > 0) {
    counts.push(translateNow('site.import.step.log.colorsAdded', { count: result.colors.length }))
  }
  if (result.fonts.length > 0) {
    counts.push(translateNow('site.import.step.log.fontsImported', { count: result.fonts.length }))
  }
  if (result.fontTokens.length > 0) {
    counts.push(translateNow('site.import.step.log.fontTokensImported', { count: result.fontTokens.length }))
  }
  if (result.scripts.length > 0) {
    counts.push(translateNow('site.import.step.log.scriptsImported', { count: result.scripts.length }))
  }
  if (droppedAtRules > 0) {
    counts.push(translateNow('site.import.step.log.atRulesDropped', { count: droppedAtRules }))
  }

  // Only the first 12 warnings are shown, and a stylesheet-heavy import can
  // produce dozens of cosmetic CSS notes — so the ones naming a specific file
  // the user has to go fetch lead, ahead of the ones that are FYI.
  const warnings = [...result.warnings].sort(
    (a, b) => rankWarning(a.kind) - rankWarning(b.kind),
  )

  return (
    <section className={styles.log} aria-label={translateNow('site.import.step.log.heading')}>
      <p className={styles.logHeading}>{translateNow('site.import.step.log.heading')}</p>
      <ul className={styles.logList}>
        {counts.map((line) => (
          <li key={line} className={styles.logLine}>{line}</li>
        ))}
      </ul>
      {warnings.length > 0 && (
        <div className={styles.warnings}>
          <p className={styles.warningsHeading}>
            <WarningDiamondSolidIcon size={12} aria-hidden="true" />
            {translateNow('site.import.step.log.warningsCount', { count: warnings.length })}
          </p>
          <ul className={styles.logList}>
            {warnings.slice(0, 12).map((w) => {
              const key = `${w.kind}:${w.path ?? ''}:${w.source ?? ''}:${w.message}`
              return (
                <li key={key} className={styles.warningItem}>
                  <span className={styles.warningKind}>{w.kind}</span>
                  <span className={styles.warningMsg}>{w.message}</span>
                </li>
              )
            })}
            {warnings.length > 12 && (
              <li className={styles.warningItem}>
                <span className={styles.warningMsg}>
                  {translateNow('site.import.step.log.moreWarnings', { count: warnings.length - 12 })}
                </span>
              </li>
            )}
          </ul>
        </div>
      )}
    </section>
  )
}

function CmsImportLog({ result }: { result: CmsImportResult }) {
  const counts = [
    translateNow('site.import.step.log.rowsAdded', { count: result.rowsInserted }),
    translateNow('site.import.step.log.rowsReplaced', { count: result.rowsReplaced }),
    translateNow('site.import.step.log.rowsSkipped', { count: result.rowsSkipped }),
    translateNow('site.import.step.log.publishedRowsAsDraft', { count: result.rowsImportedAsDraft }),
    translateNow('site.import.step.log.mediaFilesImported', { count: result.mediaImported }),
    translateNow('site.import.step.log.foldersImported', { count: result.mediaFoldersImported }),
    translateNow('site.import.step.log.redirectsImported', { count: result.redirectsImported }),
  ]

  return (
    <section className={styles.log} aria-label={translateNow('site.import.step.log.heading')}>
      <p className={styles.logHeading}>{translateNow('site.import.step.log.heading')}</p>
      <ul className={styles.logList}>
        {counts.map((line) => (
          <li key={line} className={styles.logLine}>{line}</li>
        ))}
      </ul>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function summaryLine(result: ImportResult, media: CategoryCount): string {
  const parts = [
    translateNow('site.import.step.summary.pagesCount', { count: result.pages.length }),
    translateNow('site.import.step.summary.rulesCount', { count: result.styleRules.length }),
    media.done < media.total
      ? translateNow('site.import.step.summary.mediaProgress', {
          count: media.total,
          done: media.done,
        })
      : translateNow('site.import.step.summary.mediaCount', { count: result.assets.length }),
  ]
  if (result.colors.length > 0) {
    parts.push(translateNow('site.import.step.summary.tokensCount', { count: result.colors.length }))
  }
  if (result.fontTokens.length > 0) {
    parts.push(translateNow('site.import.step.summary.fontTokensCount', { count: result.fontTokens.length }))
  }
  return parts.join(' · ')
}

/**
 * Why rows the bundle calls published are drafts after the import: it restored
 * no published version for them, so nothing would have been served.
 */
function importedAsDraftNote(count: number): string {
  return translateNow('site.import.step.importedAsDraftNote', { count })
}

function cmsSummaryLine(result: CmsImportResult): string {
  const parts = [
    translateNow('site.import.step.log.rowsAdded', { count: result.rowsInserted }),
    translateNow('site.import.step.log.rowsReplaced', { count: result.rowsReplaced }),
    translateNow('site.import.step.summary.mediaCount', { count: result.mediaImported }),
  ]
  if (result.rowsSkipped > 0) {
    parts.push(translateNow('site.import.step.log.rowsSkipped', { count: result.rowsSkipped }))
  }
  if (result.mediaFoldersImported > 0) {
    parts.push(translateNow('site.import.step.log.foldersImported', { count: result.mediaFoldersImported }))
  }
  if (result.redirectsImported > 0) {
    parts.push(translateNow('site.import.step.log.redirectsImported', { count: result.redirectsImported }))
  }
  return parts.join(' · ')
}

function categoryCount(categories: RunProgress['categories'], id: ImportCategoryId): CategoryCount {
  return categories[id] ?? { done: 0, total: 0 }
}
