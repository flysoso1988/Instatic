import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '@ui/components/Button'
import { Input } from '@ui/components/Input'
import { requestCmsPasswordReset } from '@core/persistence/auth'
import { getErrorMessage } from '@core/utils/errorMessage'
import { t as translateNow, useT } from '@admin/i18n'
import panelStyles from '../AdminEntry.module.css'
import styles from './AdminPreAuthForm.module.css'

interface ForgotPasswordFormProps {
  /** Whatever was already typed into the sign-in form's email field. */
  initialEmail: string
  onBack: () => void
}

/**
 * Ask for a password reset link. After sending, the form is replaced by a
 * note that reads the same whether or not the address has an account.
 */
export function ForgotPasswordForm({ initialEmail, onBack }: ForgotPasswordFormProps) {
  const t = useT()
  const [email, setEmail] = useState(initialEmail)
  const [submitting, setSubmitting] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const emailId = useId()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await requestCmsPasswordReset(email.trim())
      setSentTo(email.trim())
    } catch (err) {
      setError(getErrorMessage(err, translateNow('preauth.forgotRequestFailed')))
    } finally {
      setSubmitting(false)
    }
  }

  if (sentTo !== null) {
    return (
      <div className={styles.form}>
        <p className={styles.note} role="status" data-testid="admin-reset-sent">
          {t('preauth.forgotSentBefore')} <strong>{sentTo}</strong> {t('preauth.forgotSentAfter')}
        </p>
        <Button variant="secondary" size="md" fullWidth onClick={onBack}>
          {t('preauth.backToSignIn')}
        </Button>
      </div>
    )
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <p className={styles.note}>{t('preauth.forgotNote')}</p>

      <label className={styles.field} htmlFor={emailId}>
        <span>{t('preauth.email')}</span>
        <Input
          id={emailId}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          type="email"
          autoComplete="email"
        />
      </label>

      {error && (
        <p role="alert" className={panelStyles.error}>
          {error}
        </p>
      )}

      <Button variant="primary" size="md" type="submit" fullWidth busy={submitting}>
        {t('preauth.forgotSend')}
      </Button>
      <Button variant="ghost" size="md" fullWidth onClick={onBack}>
        {t('preauth.backToSignIn')}
      </Button>
    </form>
  )
}
