/**
 * ComponentParamsOverview — inspector view for declared params on the active Visual Component.
 *
 * Rendered by PropertiesPanel when:
 *   activeDocument.kind === 'visualComponent' && selectedNodeId === null && selectedSelectorClassId === null
 *
 * The parent resolves and passes the VC; this component never reads activeDocument itself.
 *
 * Architecture source: Contribution #619 Phase 3 §2
 * Constraint #269: may import from core/
 */

import { useEditorStore } from '@site/store/store'
import { findParamOrigin } from '@core/visualComponents'
import { registry } from '@core/module-engine'
import type { VisualComponent, VCParam } from '@core/visualComponents'
import { Button } from '@ui/components/Button'
import { EmptyState } from '@ui/components/EmptyState'
import { CloseIcon } from 'pixel-art-icons/icons/close'
import { t as translateNow, useT } from '@admin/i18n'
import styles from './ComponentParamsOverview.module.css'

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface ComponentParamsOverviewProps {
  vc: VisualComponent
}

// ---------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------

/**
 * Summarize a param's default value into a short display string.
 * Rules per Contribution #619 Phase 3 §2.
 */
function summarizeParamDefault(param: VCParam): string {
  switch (param.type) {
    case 'slot': {
      const nodes = Array.isArray(param.defaultValue) ? param.defaultValue : []
      return translateNow('site.properties.paramsOverview.nodesCount', { count: nodes.length })
    }
    case 'richText': {
      const n = String(param.defaultValue ?? '').length
      return translateNow('site.properties.paramsOverview.richTextChars', { count: n })
    }
    case 'image': {
      const val = String(param.defaultValue ?? '')
      if (!val) return translateNow('site.properties.paramsOverview.empty')
      const segments = val.split(/[/\\]/)
      return segments[segments.length - 1] || translateNow('site.properties.paramsOverview.empty')
    }
    case 'enum': {
      const n = param.enumOptions?.length ?? 0
      return translateNow('site.properties.paramsOverview.enumOptions', { count: n })
    }
    case 'boolean': {
      return translateNow(param.defaultValue ? 'common.on' : 'common.off')
    }
    case 'color': {
      return String(param.defaultValue ?? '')
    }
    case 'string':
    case 'url':
    case 'number': {
      const s = String(param.defaultValue ?? '')
      return s.length > 32 ? `${s.slice(0, 32)}…` : s
    }
    default: {
      const s = String(param.defaultValue ?? '')
      return s.length > 32 ? `${s.slice(0, 32)}…` : s
    }
  }
}

// ---------------------------------------------------------------------------
// ComponentParamsOverview
// ---------------------------------------------------------------------------

export function ComponentParamsOverview({ vc }: ComponentParamsOverviewProps) {
  const t = useT()
  const selectNode = useEditorStore((s) => s.selectNode)
  const removeParamWithCleanup = useEditorStore((s) => s.removeParamWithCleanup)

  return (
    <div>
      {/* ── Header strip ─────────────────────────────────────────────────── */}
      <div className={styles.header}>
        <span className={styles.kicker}>{t('site.properties.paramsOverview.header')}</span>
        <span className={styles.countChip}>{vc.params.length}</span>
      </div>

      {/* ── Content ──────────────────────────────────────────────────────── */}
      {vc.params.length === 0 ? (
        <EmptyState
          plain
          compact
          title={t('site.properties.paramsOverview.emptyTitle')}
        />
      ) : (
        <ul className={styles.paramList} aria-label={t('site.properties.paramsOverview.header')}>
          {vc.params.map((param) => {
            const origin = findParamOrigin(vc, param.id)
            const originNode = origin ? vc.tree.nodes[origin.nodeId] ?? null : null
            const moduleName = originNode
              ? (originNode.label || registry.get(originNode.moduleId)?.name || originNode.moduleId)
              : null
            const sourceLabel = origin && moduleName
              ? t('site.properties.paramsOverview.fromSource', { module: moduleName, prop: origin.propKey })
              : t('site.properties.paramsOverview.fromNone')

            return (
              <li key={param.id} className={styles.paramItem}>
                {/* Row body — navigates to origin node on click */}
                <Button
                  variant="ghost"
                  align="start"
                  fullWidth
                  className={styles.rowBtn}
                  disabled={!origin}
                  onClick={origin ? () => selectNode(origin.nodeId) : undefined}
                  aria-label={t('site.properties.paramsOverview.selectOriginAria', { name: param.name })}
                >
                  <div className={styles.rowContent}>
                    <div className={styles.rowTop}>
                      <span className={styles.paramName}>{param.name}</span>
                      <span className={styles.typeChip}>{param.type}</span>
                    </div>
                    <div className={styles.rowMeta}>
                      <span className={styles.sourceLabel}>{sourceLabel}</span>
                      <span className={styles.defaultSummary}>{summarizeParamDefault(param)}</span>
                    </div>
                  </div>
                </Button>

                {/* Remove button — sibling, not nested inside the row button */}
                <Button
                  variant="ghost"
                  size="xs"
                  iconOnly
                  aria-label={t('site.properties.paramsOverview.removeParam')}
                  tooltip={t('site.properties.paramsOverview.removeParam')}
                  className={styles.removeBtn}
                  onClick={(e) => {
                    e.stopPropagation()
                    removeParamWithCleanup(vc.id, param.id)
                  }}
                >
                  <CloseIcon size={10} color="currentColor" aria-hidden="true" />
                </Button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
