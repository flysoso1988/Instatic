import { type MouseEvent } from 'react'
import { ColorInput } from '@ui/components/ColorInput'
import type { FrameworkColorToken } from '@core/framework-schema'
import type { UpdateFrameworkColorTokenPatch } from '@site/store/slices/site/types'
import { ColorTokenEditor } from './ColorTokenEditor'
import { useT } from '@admin/i18n'
import styles from './ColorTokenCard.module.css'

interface ColorTokenCardProps {
  token: FrameworkColorToken
  categories: string[]
  expanded: boolean
  onToggle: () => void
  onPatch: (patch: UpdateFrameworkColorTokenPatch) => void
  onContextMenu: (event: MouseEvent<HTMLElement>) => void
}

export function ColorTokenCard({
  token,
  categories,
  expanded,
  onToggle,
  onPatch,
  onContextMenu,
}: ColorTokenCardProps) {
  const t = useT()
  return (
    <div className={styles.card}>
      <div className={styles.row} onContextMenu={onContextMenu}>
        <span className={styles.swatches}>
          <ColorInput
            value={token.lightValue}
            swatchValue={token.lightValue}
            fieldSize="xs"
            aria-label={t('site.colors.swatches.default', { slug: token.slug })}
            onChange={(event) => onPatch({ lightValue: event.target.value })}
          />
          {token.darkModeEnabled && (
            <ColorInput
              value={token.darkValue}
              swatchValue={token.darkValue}
              fieldSize="xs"
              aria-label={t('site.colors.swatches.alternate', { slug: token.slug })}
              onChange={(event) =>
                onPatch({
                  darkValue: event.target.value,
                  darkModeEnabled: true,
                })
              }
            />
          )}
        </span>
        {/* §8.7 — full-width structured row toggle (title + meta, expand caret pattern).
            Button's inline-flex sizing and padding cannot represent this multi-cell layout. */}
        <button
          type="button"
          className={styles.rowToggle}
          aria-expanded={expanded}
          aria-label={t('site.colors.editAria', { slug: token.slug })}
          onClick={onToggle}
          onContextMenu={onContextMenu}
        >
          <span className={styles.rowText}>
            <span className={styles.rowTitle}>--{token.slug}</span>
            <span className={styles.rowMeta}>
              {token.category.trim() || t('site.colors.uncategorized')}
            </span>
          </span>
        </button>
      </div>

      {expanded && (
        <ColorTokenEditor
          token={token}
          categories={categories}
          onPatch={onPatch}
        />
      )}
    </div>
  )
}
