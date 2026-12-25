import { LayoutSolidIcon } from 'pixel-art-icons/icons/layout-solid'
import { PictureInPictureIcon } from 'pixel-art-icons/icons/picture-in-picture'
import { useT } from '@admin/i18n'
import { Button } from '@ui/components/Button'
import type { PanelMode } from '@admin/state/workspaceLayoutStorage'
import styles from './PanelModeButton.module.css'

interface PanelModeButtonProps {
  mode: PanelMode
  panelLabel: string
  dockLocation: string
  dockSide?: 'left' | 'right'
  onToggle: () => void
}

/** Shared icon action for moving a panel between its sidebar and the canvas. */
export function PanelModeButton({
  mode,
  panelLabel,
  dockLocation,
  dockSide = 'left',
  onToggle,
}: PanelModeButtonProps) {
  const t = useT()
  const floating = mode === 'floating'
  const action = floating
    ? t('shared.panel.dock', { panel: panelLabel })
    : t('shared.panel.undock', { panel: panelLabel })
  const tooltip = floating
    ? t('shared.panel.dockIn', { location: dockLocation })
    : t('shared.panel.undockToCanvas')

  return (
    <Button
      variant="ghost"
      size="xs"
      iconOnly
      onClick={onToggle}
      aria-label={action}
      tooltip={tooltip}
    >
      {floating ? (
        <LayoutSolidIcon
          size={12}
          className={dockSide === 'right' ? styles.rightDockIcon : undefined}
          aria-hidden="true"
        />
      ) : (
        <PictureInPictureIcon size={12} aria-hidden="true" />
      )}
    </Button>
  )
}
