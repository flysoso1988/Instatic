/**
 * ConflictsStep — the third step of the Super Import wizard.
 *
 * Shows page slug, class name, design token, site file and media conflicts
 * with resolution pickers. Each row uses `ConflictRow`: renamable kinds choose
 * between auto-rename, overwrite, skip, or a custom value; files and media
 * already in the site choose between reusing them and importing again.
 * Section-level controls apply the common actions to every conflict in a
 * category, so large repeat imports do not require hundreds of row edits.
 * Every category renders through `ConflictSection`.
 *
 * The modal's Next handler auto-skips this step when there are no conflicts
 * after selection filtering. This component guards with an early return just
 * in case it's rendered without conflicts.
 */
import type { ReactNode } from 'react'
import type { ImportPlan, ConflictResolution, FileConflict } from '@core/siteImport'
import { Button } from '@ui/components/Button'
import { useT, type TranslationKey } from '@admin/i18n'
import { ConflictRow } from '../shared/ConflictRow'
import {
  classRowKey,
  crossSheetConflictKey,
  fileConflictKey,
  tokenConflictKey,
  type ConflictCategory,
  type ConflictResolutionMaps,
} from '../shared/importPlanning'
import styles from './ConflictsStep.module.css'

type BulkResolutionAction = Extract<ConflictResolution['action'], 'auto-rename' | 'overwrite' | 'skip'>

function withRenameTarget(
  choice: ConflictResolution,
  conflict: { defaultResolution: ConflictResolution },
): ConflictResolution {
  return choice.action === 'auto-rename' ? { ...conflict.defaultResolution, action: choice.action } : choice
}

const FILE_STATE_LABEL: Record<FileConflict['state'], TranslationKey> = {
  unchanged: 'site.import.conflicts.step.fileStates.unchanged',
  changed: 'site.import.conflicts.step.fileStates.changed',
  edited: 'site.import.conflicts.step.fileStates.edited',
  differs: 'site.import.conflicts.step.fileStates.differs',
}

/** One "apply to every row" button in a section header. */
interface BulkAction {
  label: string
  ariaLabel: string
  onClick: () => void
}

interface ConflictSectionProps {
  heading: string
  count: number
  bulkLegend: string
  bulkActions: BulkAction[]
  hint: ReactNode
  children: ReactNode
}

function ConflictSection({ heading, count, bulkLegend, bulkActions, hint, children }: ConflictSectionProps) {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <h3 className={styles.heading}>
          {heading} ({count})
        </h3>
        <fieldset className={styles.bulkActions}>
          <legend className={styles.bulkLegend}>{bulkLegend}</legend>
          {bulkActions.map((action) => (
            <Button
              key={action.ariaLabel}
              variant="secondary"
              size="xs"
              type="button"
              aria-label={action.ariaLabel}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          ))}
        </fieldset>
      </div>
      <p className={styles.hint}>{hint}</p>
      <div className={styles.rows}>{children}</div>
    </section>
  )
}

interface ConflictsStepProps {
  plan: ImportPlan
  classNameProblems: Map<string, string>
  resolutions: ConflictResolutionMaps
  onResolutionChange: (category: ConflictCategory, key: string, resolution: ConflictResolution) => void
}

export function ConflictsStep({ plan, classNameProblems, resolutions, onResolutionChange }: ConflictsStepProps) {
  const t = useT()
  const {
    pages: pageConflicts,
    rules: ruleConflicts,
    tokens: tokenConflicts,
    crossSheetClasses: crossSheetConflicts,
    files: fileConflicts,
    media: mediaConflicts,
  } = plan.conflicts
  const pageBulkOverwriteAvailable = pageConflicts.every((conflict) => conflict.existingPageId !== '')

  if (
    pageConflicts.length === 0 &&
    ruleConflicts.length === 0 &&
    tokenConflicts.length === 0 &&
    crossSheetConflicts.length === 0 &&
    fileConflicts.length === 0 &&
    mediaConflicts.length === 0
  ) {
    return null
  }

  function applyPageResolutionToAll(action: BulkResolutionAction) {
    for (const conflict of pageConflicts) {
      onResolutionChange('pages', conflict.source, withRenameTarget({ action }, conflict))
    }
  }

  function applyRuleResolutionToAll(action: BulkResolutionAction) {
    for (const conflict of ruleConflicts) {
      onResolutionChange('rules', conflict.desiredName, withRenameTarget({ action }, conflict))
    }
  }

  function applyTokenResolutionToAll(action: BulkResolutionAction) {
    for (const conflict of tokenConflicts) {
      onResolutionChange('tokens', tokenConflictKey(conflict), withRenameTarget({ action }, conflict))
    }
  }

  function applyCrossSheetResolutionToAll(action: BulkResolutionAction) {
    for (const conflict of crossSheetConflicts) {
      onResolutionChange('crossSheetClasses', crossSheetConflictKey(conflict), withRenameTarget({ action }, conflict))
    }
  }

  function applyFileResolutionToAll(action: 'skip' | 'overwrite') {
    for (const conflict of fileConflicts) onResolutionChange('files', fileConflictKey(conflict), { action })
  }

  function applyMediaResolutionToAll(action: 'skip' | 'auto-rename') {
    for (const conflict of mediaConflicts) onResolutionChange('media', conflict.sourcePath, { action })
  }

  return (
    <div className={styles.wrapper}>
      {pageConflicts.length > 0 && (
        <ConflictSection
          heading={t('site.import.conflicts.step.pages.heading')}
          count={pageConflicts.length}
          bulkLegend={t('site.import.conflicts.step.pages.bulkLegend')}
          bulkActions={[
            {
              label: t('site.import.conflicts.step.renameAll'),
              ariaLabel: t('site.import.conflicts.step.pages.renameAllAria'),
              onClick: () => applyPageResolutionToAll('auto-rename'),
            },
            {
              label: t('site.import.conflicts.step.skipAll'),
              ariaLabel: t('site.import.conflicts.step.pages.skipAllAria'),
              onClick: () => applyPageResolutionToAll('skip'),
            },
            ...(pageBulkOverwriteAvailable
              ? [{
                  label: t('site.import.conflicts.step.overwriteAll'),
                  ariaLabel: t('site.import.conflicts.step.pages.overwriteAllAria'),
                  onClick: () => applyPageResolutionToAll('overwrite'),
                }]
              : []),
          ]}
          hint={t('site.import.conflicts.step.pages.hint')}
        >
          {pageConflicts.map((conflict) => (
            <ConflictRow
              key={conflict.source}
              kind="page"
              source={conflict.source}
              desired={conflict.desiredSlug}
              current={resolutions.pages.get(conflict.source) ?? conflict.defaultResolution}
              // No existing page id ⇒ intra-batch collision; nothing to overwrite.
              canOverwrite={conflict.existingPageId !== ''}
              onChange={(next) => onResolutionChange('pages', conflict.source, withRenameTarget(next, conflict))}
            />
          ))}
        </ConflictSection>
      )}

      {ruleConflicts.length > 0 && (
        <ConflictSection
          heading={t('site.import.conflicts.step.rules.heading')}
          count={ruleConflicts.length}
          bulkLegend={t('site.import.conflicts.step.rules.bulkLegend')}
          bulkActions={[
            {
              label: t('site.import.conflicts.step.renameAll'),
              ariaLabel: t('site.import.conflicts.step.rules.renameAllAria'),
              onClick: () => applyRuleResolutionToAll('auto-rename'),
            },
            {
              label: t('site.import.conflicts.step.skipAll'),
              ariaLabel: t('site.import.conflicts.step.rules.skipAllAria'),
              onClick: () => applyRuleResolutionToAll('skip'),
            },
            {
              label: t('site.import.conflicts.step.overwriteAll'),
              ariaLabel: t('site.import.conflicts.step.rules.overwriteAllAria'),
              onClick: () => applyRuleResolutionToAll('overwrite'),
            },
          ]}
          hint={t('site.import.conflicts.step.rules.hint')}
        >
          {ruleConflicts.map((conflict) => (
            <ConflictRow
              key={conflict.desiredName}
              kind="rule"
              source={conflict.source}
              desired={conflict.desiredName}
              current={resolutions.rules.get(conflict.desiredName) ?? conflict.defaultResolution}
              error={classNameProblems.get(classRowKey('rule', conflict.desiredName))}
              onChange={(next) => onResolutionChange('rules', conflict.desiredName, withRenameTarget(next, conflict))}
            />
          ))}
        </ConflictSection>
      )}

      {crossSheetConflicts.length > 0 && (
        <ConflictSection
          heading={t('site.import.conflicts.step.crossSheet.heading')}
          count={crossSheetConflicts.length}
          bulkLegend={t('site.import.conflicts.step.crossSheet.bulkLegend')}
          bulkActions={[
            {
              label: t('site.import.conflicts.step.renameAll'),
              ariaLabel: t('site.import.conflicts.step.crossSheet.renameAllAria'),
              onClick: () => applyCrossSheetResolutionToAll('auto-rename'),
            },
            {
              label: t('site.import.conflicts.step.crossSheet.keepFirstAll'),
              ariaLabel: t('site.import.conflicts.step.crossSheet.keepFirstAllAria'),
              onClick: () => applyCrossSheetResolutionToAll('skip'),
            },
          ]}
          hint={t('site.import.conflicts.step.crossSheet.hint')}
        >
          {crossSheetConflicts.map((conflict) => {
            const key = crossSheetConflictKey(conflict)
            return (
              <ConflictRow
                key={key}
                kind="rule"
                source={conflict.kind === 'leak'
                  ? t('site.import.conflicts.step.crossSheet.leakSource', {
                      source: conflict.sources[0],
                      pages: conflict.pageSources.join(', '),
                    })
                  : t('site.import.conflicts.step.crossSheet.source', {
                      sources: conflict.sources.join(', ')
                        || t('site.import.conflicts.step.crossSheet.importedStylesheets'),
                      pages: conflict.pageSources.join(', '),
                    })}
                desired={conflict.desiredName}
                current={resolutions.crossSheetClasses.get(key) ?? conflict.defaultResolution}
                error={classNameProblems.get(classRowKey('cross-sheet', key))}
                onChange={(next) => onResolutionChange('crossSheetClasses', key, withRenameTarget(next, conflict))}
              />
            )
          })}
        </ConflictSection>
      )}

      {tokenConflicts.length > 0 && (
        <ConflictSection
          heading={t('site.import.conflicts.step.tokens.heading')}
          count={tokenConflicts.length}
          bulkLegend={t('site.import.conflicts.step.tokens.bulkLegend')}
          bulkActions={[
            {
              label: t('site.import.conflicts.step.renameAll'),
              ariaLabel: t('site.import.conflicts.step.tokens.renameAllAria'),
              onClick: () => applyTokenResolutionToAll('auto-rename'),
            },
            {
              label: t('site.import.conflicts.step.skipAll'),
              ariaLabel: t('site.import.conflicts.step.tokens.skipAllAria'),
              onClick: () => applyTokenResolutionToAll('skip'),
            },
            {
              label: t('site.import.conflicts.step.overwriteAll'),
              ariaLabel: t('site.import.conflicts.step.tokens.overwriteAllAria'),
              onClick: () => applyTokenResolutionToAll('overwrite'),
            },
          ]}
          hint={
            <>
              {t('site.import.conflicts.step.tokens.hintBefore')} <code>--variable</code>{' '}
              {t('site.import.conflicts.step.tokens.hintAfter')}
            </>
          }
        >
          {tokenConflicts.map((conflict) => {
            const key = tokenConflictKey(conflict)
            const label = conflict.kind === 'color'
              ? t('site.import.conflicts.step.tokens.color')
              : t('site.import.conflicts.step.tokens.font')
            return (
              <ConflictRow
                key={key}
                kind="token"
                source={t('site.import.conflicts.step.tokens.source', {
                  label,
                  variable: conflict.desiredVariable,
                })}
                desired={conflict.desiredVariable}
                current={resolutions.tokens.get(key) ?? conflict.defaultResolution}
                onChange={(next) => onResolutionChange('tokens', key, withRenameTarget(next, conflict))}
              />
            )
          })}
        </ConflictSection>
      )}

      {fileConflicts.length > 0 && (
        <ConflictSection
          heading={t('site.import.conflicts.step.files.heading')}
          count={fileConflicts.length}
          bulkLegend={t('site.import.conflicts.step.files.bulkLegend')}
          bulkActions={[
            {
              label: t('site.import.conflicts.step.files.useExistingAll'),
              ariaLabel: t('site.import.conflicts.step.files.useExistingAllAria'),
              onClick: () => applyFileResolutionToAll('skip'),
            },
            {
              label: t('site.import.conflicts.step.files.replaceAll'),
              ariaLabel: t('site.import.conflicts.step.files.replaceAllAria'),
              onClick: () => applyFileResolutionToAll('overwrite'),
            },
          ]}
          hint={t('site.import.conflicts.step.files.hint')}
        >
          {fileConflicts.map((conflict) => {
            const key = fileConflictKey(conflict)
            return (
              <ConflictRow
                key={key}
                kind="file"
                source={t('site.import.conflicts.step.files.source', {
                  kind: conflict.kind === 'script'
                    ? t('site.import.conflicts.step.files.script')
                    : t('site.import.conflicts.step.files.stylesheet'),
                  state: t(FILE_STATE_LABEL[conflict.state]),
                })}
                desired={conflict.sitePath}
                current={resolutions.files.get(key) ?? conflict.defaultResolution}
                onChange={(next) => onResolutionChange('files', key, next)}
              />
            )
          })}
        </ConflictSection>
      )}

      {mediaConflicts.length > 0 && (
        <ConflictSection
          heading={t('site.import.conflicts.step.media.heading')}
          count={mediaConflicts.length}
          bulkLegend={t('site.import.conflicts.step.media.bulkLegend')}
          bulkActions={[
            {
              label: t('site.import.conflicts.step.media.useExistingAll'),
              ariaLabel: t('site.import.conflicts.step.media.useExistingAllAria'),
              onClick: () => applyMediaResolutionToAll('skip'),
            },
            {
              label: t('site.import.conflicts.step.media.uploadCopies'),
              ariaLabel: t('site.import.conflicts.step.media.uploadCopiesAllAria'),
              onClick: () => applyMediaResolutionToAll('auto-rename'),
            },
          ]}
          hint={t('site.import.conflicts.step.media.hint')}
        >
          {mediaConflicts.map((conflict) => (
            <ConflictRow
              key={conflict.sourcePath}
              kind="media"
              source={conflict.sourcePath}
              desired={conflict.existingFilename}
              current={resolutions.media.get(conflict.sourcePath) ?? conflict.defaultResolution}
              onChange={(next) => onResolutionChange('media', conflict.sourcePath, next)}
            />
          ))}
        </ConflictSection>
      )}
    </div>
  )
}
