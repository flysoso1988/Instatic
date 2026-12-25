import type { CSSProperties } from 'react'
import { useT, type TranslationKey } from '@admin/i18n'
import { registry } from '@core/module-engine'
import {
  getNodeClassNames,
  getNodeDisplayName,
  getNodeHtmlTag,
  type PageNode,
  type StyleRuleRegistry,
} from '@core/page-tree'
import type { VisualComponent } from '@core/visualComponents'
import { Button } from '@ui/components/Button'
import type { CanvasTreeLadderRow } from './canvasTreeLadder'
import styles from './BreakpointSelectionOverlay.module.css'

interface CanvasTreeLadderRowButtonProps {
  row: CanvasTreeLadderRow
  node: PageNode
  highlighted: boolean
  styleRules: StyleRuleRegistry
  visualComponents: ReadonlyArray<VisualComponent>
  role?: 'button' | 'menuitem'
  onHighlight: (nodeId: string) => void
  onCommit: (nodeId: string) => void
}

export function CanvasTreeLadderRowButton({
  row,
  node,
  highlighted,
  styleRules,
  visualComponents,
  role,
  onHighlight,
  onCommit,
}: CanvasTreeLadderRowButtonProps) {
  const t = useT()
  const definition = registry.get(node.moduleId)
  const displayName = getNodeDisplayName(node, definition, visualComponents)
  const htmlTag = getNodeHtmlTag(node, definition)
  const classNames = getNodeClassNames(node, styleRules)
  const visibleClassNames = classNames.slice(0, 2)
  const extraClassCount = Math.max(0, classNames.length - visibleClassNames.length)
  const relationLabel = t(treeLadderRelationKey(row))

  return (
    <Button
      role={role}
      variant="ghost"
      size="sm"
      align="between"
      fullWidth
      className={styles.treeLadderRow}
      data-relation={row.relation}
      active={highlighted}
      aria-current={highlighted ? 'true' : undefined}
      aria-label={t('site.canvas.treeLadder.rowAria', { name: displayName, relation: relationLabel })}
      style={{ '--tree-ladder-depth': row.depth } as CSSProperties}
      onMouseEnter={() => onHighlight(row.nodeId)}
      onPointerDown={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation()
        onCommit(row.nodeId)
      }}
    >
      <span className={styles.treeLadderMain}>
        {htmlTag ? (
          <span className={styles.treeLadderTag}>{htmlTag}</span>
        ) : (
          <span className={styles.treeLadderFallbackName}>{displayName}</span>
        )}
        {visibleClassNames.map((className) => (
          <span key={className} className={styles.treeLadderClass}>
            .{className}
          </span>
        ))}
        {extraClassCount > 0 && (
          <span className={styles.treeLadderClassMore}>+{extraClassCount}</span>
        )}
      </span>
      <span className={styles.treeLadderRelation}>{relationLabel}</span>
    </Button>
  )
}

function treeLadderRelationKey(row: CanvasTreeLadderRow): TranslationKey {
  if (row.relation === 'current') return 'site.canvas.treeLadder.relations.current'
  if (row.relation === 'firstChild') return 'site.canvas.treeLadder.relations.firstChild'
  return row.depth === 0
    ? 'site.canvas.treeLadder.relations.root'
    : 'site.canvas.treeLadder.relations.parent'
}
