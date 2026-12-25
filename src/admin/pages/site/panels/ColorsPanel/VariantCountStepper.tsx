import { Button } from '@ui/components/Button'
import { MinusIcon } from 'pixel-art-icons/icons/minus'
import { PlusIcon } from 'pixel-art-icons/icons/plus'
import { MAX_VARIANT_COUNT } from './helpers'
import { useT } from '@admin/i18n'
import styles from './VariantCountStepper.module.css'

interface VariantCountStepperProps {
  label: 'shade' | 'tint'
  count: number
  onCountChange: (count: number) => void
}

export function VariantCountStepper({
  label,
  count,
  onCountChange,
}: VariantCountStepperProps) {
  const t = useT()
  const min = 0
  const max = MAX_VARIANT_COUNT
  const kindLabel = t(label === 'shade' ? 'site.colors.shade' : 'site.colors.tint')
  const lowerLabel = kindLabel.toLowerCase()

  return (
    <div
      className={styles.stepperRow}
      role="group"
      aria-label={t('site.colors.variantsLabel', { kind: kindLabel })}
    >
      <span>{t('site.colors.variantsLabel', { kind: kindLabel })}</span>
      <div className={styles.stepperControl}>
        <Button
          variant="ghost"
          size="xs"
          iconOnly
          aria-label={t('site.colors.decreaseVariants', { kind: lowerLabel })}
          disabled={count <= min}
          onClick={() => onCountChange(Math.max(min, count - 1))}
        >
          <MinusIcon size={12} aria-hidden="true" />
        </Button>
        <span className={styles.stepperValue} aria-live="polite">
          {count}
        </span>
        <Button
          variant="ghost"
          size="xs"
          iconOnly
          aria-label={t('site.colors.increaseVariants', { kind: lowerLabel })}
          disabled={count >= max}
          onClick={() => onCountChange(Math.min(max, count + 1))}
        >
          <PlusIcon size={12} aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}
