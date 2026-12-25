/**
 * FlexWrapControl — 3 segments (Nowrap / Wrap / Wrap-reverse) for `flex-wrap`.
 */

import { SegmentedControl } from '@ui/components/SegmentedControl'
import { TextWrapIcon } from 'pixel-art-icons/icons/text-wrap'
import { useT } from '@admin/i18n'
import { LabeledControl } from './LabeledControl'

interface FlexWrapControlProps {
  value: string | undefined
  isSet: boolean
  onChange: (value: string) => void
  onClear: () => void
}

export function FlexWrapControl({ value, isSet, onChange, onClear }: FlexWrapControlProps) {
  const t = useT()
  return (
    <LabeledControl label={t('site.properties.layout.wrapLabel')} isSet={isSet}>
      <SegmentedControl
        size="sm"
        fullWidth
        aria-label={t('site.properties.layout.flexWrap')}
        value={value}
        onChange={onChange}
        onClear={onClear}
        options={[
          {
            value: 'nowrap',
            label: t('site.properties.layout.wrapNo'),
            ariaLabel: t('site.properties.layout.noWrap'),
            tooltip: 'nowrap',
          },
          {
            value: 'wrap',
            icon: <TextWrapIcon size={14} />,
            ariaLabel: t('site.properties.layout.wrap'),
            tooltip: 'wrap',
          },
          {
            value: 'wrap-reverse',
            label: t('site.properties.layout.wrapRev'),
            ariaLabel: t('site.properties.layout.wrapReverse'),
            tooltip: 'wrap-reverse',
          },
        ]}
      />
    </LabeledControl>
  )
}
