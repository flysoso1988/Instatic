import { parseVariant } from '@core/fonts'
import { t as translateNow, type TranslationKey } from '@admin/i18n'

/**
 * Category filter chip options. The first chip is `All`; the rest mirror the
 * five Google Fonts categories present in our bundled snapshot
 * (Sans Serif × 710, Display × 463, Serif × 347, Handwriting × 252, Monospace × 50).
 */
export const CATEGORY_FILTERS: { value: string; labelKey: TranslationKey }[] = [
  { value: 'all', labelKey: 'site.typography.googleFont.categories.all' },
  { value: 'Sans Serif', labelKey: 'site.typography.googleFont.categories.sans' },
  { value: 'Serif', labelKey: 'site.typography.googleFont.categories.serif' },
  { value: 'Display', labelKey: 'site.typography.googleFont.categories.display' },
  { value: 'Handwriting', labelKey: 'site.typography.googleFont.categories.handwriting' },
  { value: 'Monospace', labelKey: 'site.typography.googleFont.categories.mono' },
]

const WEIGHT_NAME_KEYS: Record<number, TranslationKey> = {
  100: 'site.typography.googleFont.weights.thin',
  200: 'site.typography.googleFont.weights.extraLight',
  300: 'site.typography.googleFont.weights.light',
  400: 'site.typography.googleFont.weights.regular',
  500: 'site.typography.googleFont.weights.medium',
  600: 'site.typography.googleFont.weights.semiBold',
  700: 'site.typography.googleFont.weights.bold',
  800: 'site.typography.googleFont.weights.extraBold',
  900: 'site.typography.googleFont.weights.black',
}

export function variantLabel(variant: string): string {
  const parsed = parseVariant(variant)
  if (!parsed) return variant
  const weightKey = WEIGHT_NAME_KEYS[parsed.weight]
  const weightName = weightKey
    ? translateNow(weightKey)
    : translateNow('site.typography.customFont.weightFallback', { weight: parsed.weight })
  return parsed.italic
    ? translateNow('site.typography.customFont.italicSuffix', { label: weightName })
    : weightName
}
