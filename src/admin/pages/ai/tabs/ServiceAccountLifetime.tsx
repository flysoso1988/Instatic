import { useId } from 'react'
import { FormField } from '@ui/components/FormField'
import { Select } from '@ui/components/Select'
import { useT, type TranslationKey } from '@admin/i18n'

const expiryOptions: ReadonlyArray<{ value: string; labelKey: TranslationKey }> = [
  { value: '1', labelKey: 'ai.cli.lifetime.hour1' },
  { value: '8', labelKey: 'ai.cli.lifetime.hours8' },
  { value: '24', labelKey: 'ai.cli.lifetime.day1' },
  { value: '168', labelKey: 'ai.cli.lifetime.days7' },
  { value: '720', labelKey: 'ai.cli.lifetime.days30' },
]

export function ServiceAccountLifetime({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const t = useT()
  const id = useId()
  return <FormField label={t('ai.cli.expiresAfter')} htmlFor={id}>
    <Select id={id} value={value} options={expiryOptions.map(({ value: optionValue, labelKey }) => ({ value: optionValue, label: t(labelKey) }))} onChange={event => onChange(event.currentTarget.value)} />
  </FormField>
}
