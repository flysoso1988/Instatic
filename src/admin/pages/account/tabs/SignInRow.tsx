import { useId, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { changeCurrentUserPassword, updateCurrentUserProfile } from '@core/persistence'
import { isValidEmail } from '@core/utils/email'
import { getErrorMessage } from '@core/utils/errorMessage'
import { Button } from '@ui/components/Button'
import { Input } from '@ui/components/Input'
import { AccountRow } from './AccountRow'
import { isStepUpCancelled } from './securityErrors'
import { formatSecurityDate } from './securityFormat'
import { type AccountSecurityProps, reportSecurityError, reportSecuritySuccess } from './securityFeedback'
import { t as translateNow, useT } from '@admin/i18n'
import styles from '../AccountPage.module.css'

type SignInField = 'email' | 'password'

interface SignInRowProps extends AccountSecurityProps {
  field: SignInField
}

export function SignInRow(props: SignInRowProps) {
  const t = useT()
  const { field, user, busy } = props
  const [editing, setEditing] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)
  const title = field === 'email' ? t('account.signIn.email') : t('account.signIn.password')
  const formId = useId()

  useLayoutEffect(() => {
    if (!editing && restoreFocus.current) {
      restoreFocus.current = false
      trigger.current?.focus()
    }
  }, [editing])

  function closeEditor() {
    restoreFocus.current = true
    setEditing(false)
  }

  let status = user.email
  if (field === 'password') {
    status = user.passwordUpdatedAt
      ? t('account.signIn.lastChanged', { date: formatSecurityDate(user.passwordUpdatedAt) })
      : user.lastLoginAt
        ? t('account.signIn.lastLogin', { date: formatSecurityDate(user.lastLoginAt) })
        : t('account.signIn.passwordNeverUsed')
  }

  return (
    <AccountRow
      title={title}
      status={status}
      testId={field === 'password' ? 'security-password-card' : 'account-email-row'}
      action={
        <Button
          ref={trigger}
          variant="secondary"
          disabled={busy !== null}
          aria-expanded={editing}
          data-testid={field === 'password' ? 'security-change-password' : undefined}
          onClick={() => setEditing(true)}
        >
          {field === 'email' ? t('account.signIn.changeEmail') : t('account.signIn.changePassword')}
        </Button>
      }
      editor={editing && <SignInForm {...props} id={formId} onClose={closeEditor} />}
    />
  )
}

interface SignInFormProps extends SignInRowProps {
  id: string
  onClose: () => void
}

function SignInForm({ field, user, busy, setBusy, setSessionUser, runStepUp, id, onClose }: SignInFormProps) {
  const t = useT()
  const isEmail = field === 'email'
  const [value, setValue] = useState(isEmail ? user.email : '')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState<{ field: 'value' | 'confirmation'; message: string } | null>(null)
  const firstField = useRef<HTMLInputElement>(null)

  const confirmField = useRef<HTMLInputElement>(null)

  useLayoutEffect(() => { firstField.current?.focus() }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    if (isEmail && !isValidEmail(value.trim())) {
      setError({ field: 'value', message: t('account.signIn.invalidEmail') })
      firstField.current?.focus()
      return
    }
    if (!isEmail && value.length < 12) {
      setError({ field: 'value', message: t('account.signIn.passwordTooShort') })
      firstField.current?.focus()
      return
    }
    const matches = isEmail
      ? value.trim().toLowerCase() === confirmation.trim().toLowerCase()
      : value === confirmation
    if (!matches) {
      const message = isEmail ? t('account.signIn.emailsMismatch') : t('account.signIn.passwordsMismatch')
      setError({ field: 'confirmation', message })
      confirmField.current?.focus()
      return
    }

    setError(null)
    setBusy(field)
    try {
      const updated = await runStepUp(() => isEmail
        ? updateCurrentUserProfile({ displayName: user.displayName, email: value.trim() })
        : changeCurrentUserPassword({ newPassword: value }))
      setSessionUser(updated)
      reportSecuritySuccess(translateNow(isEmail ? 'account.signIn.emailUpdated' : 'account.signIn.passwordUpdated'))
      onClose()
    } catch (err) {
      if (!isStepUpCancelled(err)) {
        reportSecurityError(getErrorMessage(
          err,
          translateNow(isEmail ? 'account.signIn.updateEmailFailed' : 'account.signIn.updatePasswordFailed'),
        ))
      }
    } finally {
      setBusy(null)
    }
  }

  return (
    <form
      id={id}
      noValidate
      aria-label={isEmail ? t('account.signIn.changeEmail') : t('account.signIn.changePassword')}
      className={styles.signInEditor}
      onSubmit={submit}
      onKeyDown={event => {
        if (event.key !== 'Escape' || event.defaultPrevented || event.nativeEvent.isComposing || busy) return
        event.preventDefault()
        event.stopPropagation()
        onClose()
      }}
    >
      <div className={styles.dialogField}>
        <label htmlFor={id + '-value'} className={styles.dialogLabel}>{isEmail ? t('account.signIn.newEmailAddress') : t('account.signIn.newPassword')}</label>
        <Input
          ref={firstField}
          id={id + '-value'}
          type={isEmail ? 'email' : 'password'}
          autoComplete={isEmail ? 'email' : 'new-password'}
          value={value}
          disabled={busy !== null}
          required
          aria-invalid={error?.field === 'value' || undefined}
          aria-describedby={error?.field === 'value' ? id + '-error' : id + '-hint'}
          onChange={event => { setValue(event.currentTarget.value); setError(null) }}
          data-testid={isEmail ? 'profile-email' : 'security-password-new'}
        />
        {error?.field === 'value' && <p id={id + '-error'} className={styles.error} role="alert">{error.message}</p>}
      </div>
      <div className={styles.dialogField}>
        <label htmlFor={id + '-confirm'} className={styles.dialogLabel}>
          {isEmail ? t('account.signIn.confirmNewEmail') : t('account.signIn.confirmNewPassword')}
        </label>
        <Input
          ref={confirmField}
          id={id + '-confirm'}
          type={isEmail ? 'email' : 'password'}
          autoComplete={isEmail ? 'off' : 'new-password'}
          value={confirmation}
          disabled={busy !== null}
          required
          aria-invalid={error?.field === 'confirmation' || undefined}
          aria-describedby={error?.field === 'confirmation' ? id + '-error' : undefined}
          onChange={event => { setConfirmation(event.currentTarget.value); setError(null) }}
          data-testid={isEmail ? undefined : 'security-password-confirm'}
        />
        {error?.field === 'confirmation' && <p id={id + '-error'} className={styles.error} role="alert">{error.message}</p>}
      </div>
      <p id={id + '-hint'} className={styles.secondaryText}>
        {isEmail ? t('account.signIn.emailHint') : t('account.signIn.passwordHint')}
      </p>
      <div className={styles.editorActions}>
        <Button
          type="submit"
          variant="primary"
          busy={busy === field}
          disabled={busy !== null || (isEmail && value.trim() === user.email)}
          data-testid={isEmail ? undefined : 'security-password-submit'}
        >
          {isEmail ? t('account.signIn.saveEmail') : t('account.signIn.savePassword')}
        </Button>
        <Button variant="secondary" disabled={busy !== null} onClick={onClose}>{t('common.cancel')}</Button>
      </div>
    </form>
  )
}
