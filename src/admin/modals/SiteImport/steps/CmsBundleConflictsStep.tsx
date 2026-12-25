import type { BundleRowConflict } from '@core/data/bundleSchema'
import type { ConflictResolution } from '@core/siteImport'
import {
  cmsRowConflictKey,
  defaultCmsRowConflictResolution,
} from '../shared/cmsBundleFlow'
import { ConflictRow } from '../shared/ConflictRow'
import { useT } from '@admin/i18n'
import styles from './ConflictsStep.module.css'

interface CmsBundleConflictsStepProps {
  conflicts: BundleRowConflict[]
  resolutions: Map<string, ConflictResolution>
  onResolutionChange: (key: string, resolution: ConflictResolution) => void
}

export function CmsBundleConflictsStep({
  conflicts,
  resolutions,
  onResolutionChange,
}: CmsBundleConflictsStepProps) {
  const t = useT()
  if (conflicts.length === 0) return null

  return (
    <div className={styles.wrapper}>
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h3 className={styles.heading}>
            {t('site.import.cmsReview.conflicts.heading', { count: conflicts.length })}
          </h3>
        </div>
        <p className={styles.hint}>
          {t('site.import.cmsReview.conflicts.hint')}
        </p>
        <div className={styles.rows}>
          {conflicts.map((conflict) => {
            const key = cmsRowConflictKey(conflict)
            return (
              <ConflictRow
                key={key}
                kind="page"
                source={`${conflict.tableName} · ${conflict.rowTitle}`}
                desired={conflict.slug}
                current={resolutions.get(key) ?? defaultCmsRowConflictResolution(conflict)}
                canOverwrite={false}
                onChange={(next) => onResolutionChange(key, next)}
              />
            )
          })}
        </div>
      </section>
    </div>
  )
}
