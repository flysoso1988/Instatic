import { ColorInput } from '@ui/components/ColorInput'
import { useT } from '@admin/i18n'
import type { ColorPreviewVariable } from './helpers'
import styles from './ColorVariantPreview.module.css'

interface ColorVariantPreviewProps {
  kind: 'shade' | 'tint'
  tokenSlug: string
  variables: ColorPreviewVariable[]
}

export function ColorVariantPreview({
  kind,
  tokenSlug,
  variables,
}: ColorVariantPreviewProps) {
  const t = useT()
  if (variables.length === 0) return null
  const kindLabel = t(kind === 'shade' ? 'site.colors.shade' : 'site.colors.tint')

  return (
    <div
      className={styles.variantPreview}
      aria-label={t('site.colors.previewsAria', { kind: kindLabel })}
    >
      {variables.map((variable) => (
        <ColorInput
          key={variable.name}
          value={variable.value}
          swatchValue={variable.value}
          fieldSize="xs"
          disabled
          aria-label={t('site.colors.previewAria', {
            kind: kindLabel,
            slug: tokenSlug,
            variant: variable.variantName ?? variable.variantId,
          })}
        />
      ))}
    </div>
  )
}
