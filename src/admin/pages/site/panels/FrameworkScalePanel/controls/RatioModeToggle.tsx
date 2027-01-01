import { Button } from '@ui/components/Button'
import { EditSolidIcon } from 'pixel-art-icons/icons/edit-solid'
import { useT } from '@admin/i18n'
import styles from './RatioModeToggle.module.css'

/**
 * Compact "switch the ratio field between preset list and custom number"
 * toggle. Designed to sit in the labelSuffix slot of a ControlRow so it
 * never competes with the input for horizontal space.
 */
export function RatioModeToggle({
  isCustom,
  ariaLabel,
  onToggle,
}: {
  isCustom: boolean
  ariaLabel: string
  onToggle: () => void
}) {
  const t = useT()
  return (
    <Button
      variant="ghost"
      size="xs"
      iconOnly
      className={styles.ratioToggle}
      aria-label={ariaLabel}
      tooltip={isCustom ? t('site.framework.scale.choosePresetRatio') : t('site.framework.scale.enterCustomRatio')}
      pressed={isCustom}
      onClick={onToggle}
    >
      <EditSolidIcon size={11} aria-hidden="true" />
    </Button>
  )
}
