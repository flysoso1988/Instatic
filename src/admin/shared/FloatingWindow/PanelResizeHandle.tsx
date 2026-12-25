import { useT } from '@admin/i18n'
import type { PanelResizeHandleProps } from './useResizablePanel'
import styles from './PanelResizeHandle.module.css'

interface ResizeHandleProps {
  panelLabel: string
  resizeHandleProps: PanelResizeHandleProps
}

/** Bottom-right pointer and keyboard affordance for a floating panel. */
export function PanelResizeHandle({
  panelLabel,
  resizeHandleProps,
}: ResizeHandleProps) {
  const t = useT()
  const label = t('shared.panel.resize', { panel: panelLabel })
  return (
    <div
      {...resizeHandleProps}
      role="separator"
      aria-label={label}
      tabIndex={0}
      className={styles.handle}
      title={label}
    />
  )
}
