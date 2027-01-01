import { useState, type ChangeEvent } from 'react'
import { setUserPreference } from '@core/persistence/userPreferences'
import { getErrorMessage } from '@core/utils/errorMessage'
import {
  LOCALE_LABELS,
  SUPPORTED_LOCALES,
  changeLocale,
  isLocale,
  t as translateNow,
  useLocale,
  useT,
} from '@admin/i18n'
import { Select } from '@ui/components/Select'
import { pushToast } from '@ui/components/Toast'
import { AccountRow } from './AccountRow'
import styles from '../AccountPage.module.css'

export function LanguageRow() {
  const t = useT()
  const locale = useLocale()
  const [saving, setSaving] = useState(false)

  async function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value
    if (!isLocale(next) || next === locale || saving) return

    const previous = locale
    setSaving(true)
    try {
      const applied = await changeLocale(next)
      if (applied !== next) {
        throw new Error(`Locale "${next}" is not available`)
      }
      await setUserPreference('locale', { locale: next })
      // Imperative callback: read the active locale at call time so the toast
      // uses the newly applied language rather than the render-time one.
      pushToast({ kind: 'success', title: translateNow('account.preferences.languageSaved') })
    } catch (err) {
      await changeLocale(previous)
      console.error('[account] failed to save language preference:', err)
      const message = translateNow('account.preferences.languageSaveFailed')
      pushToast({
        kind: 'error',
        title: message,
        body: getErrorMessage(err, message),
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <AccountRow
      title={t('account.preferences.languageLabel')}
      status={t('account.preferences.languageDescription')}
      testId="account-language-row"
      action={
        <div className={styles.languageSelect}>
          <Select
            aria-label={t('account.preferences.languageLabel')}
            data-testid="account-language-select"
            value={locale}
            disabled={saving}
            options={SUPPORTED_LOCALES.map((code) => ({
              value: code,
              label: LOCALE_LABELS[code],
            }))}
            onChange={handleChange}
          />
        </div>
      }
    />
  )
}
