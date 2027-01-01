/**
 * FlexDirectionControl — 4 connected icon buttons (row, column, and reverses)
 * for `flex-direction`.
 */

import { SegmentedControl } from '@ui/components/SegmentedControl'
import { ArrowRightIcon } from 'pixel-art-icons/icons/arrow-right'
import { ArrowLeftIcon } from 'pixel-art-icons/icons/arrow-left'
import { ArrowDownIcon } from 'pixel-art-icons/icons/arrow-down'
import { ArrowUpIcon } from 'pixel-art-icons/icons/arrow-up'
import { useT } from '@admin/i18n'
import { LabeledControl } from './LabeledControl'

interface FlexDirectionControlProps {
  value: string | undefined
  isSet: boolean
  onChange: (value: string) => void
  onClear: () => void
}

export function FlexDirectionControl({ value, isSet, onChange, onClear }: FlexDirectionControlProps) {
  const t = useT()
  return (
    <LabeledControl label={t('site.properties.layout.direction')} isSet={isSet}>
      <SegmentedControl
        size="sm"
        fullWidth
        aria-label={t('site.properties.layout.flexDirection')}
        value={value}
        onChange={onChange}
        onClear={onClear}
        options={[
          {
            value: 'row',
            icon: <ArrowRightIcon size={14} />,
            ariaLabel: t('site.properties.layout.row'),
            tooltip: 'row',
          },
          {
            value: 'column',
            icon: <ArrowDownIcon size={14} />,
            ariaLabel: t('site.properties.layout.column'),
            tooltip: 'column',
          },
          {
            value: 'row-reverse',
            icon: <ArrowLeftIcon size={14} />,
            ariaLabel: t('site.properties.layout.rowReverse'),
            tooltip: 'row-reverse',
          },
          {
            value: 'column-reverse',
            icon: <ArrowUpIcon size={14} />,
            ariaLabel: t('site.properties.layout.columnReverse'),
            tooltip: 'column-reverse',
          },
        ]}
      />
    </LabeledControl>
  )
}
