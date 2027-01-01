import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '@ui/components/Button'
import { Input } from '@ui/components/Input'
import {
  checkCmsPasswordResetToken,
  confirmCmsPasswordReset,
  getCmsPublicSite,
  type CmsPublicSite,
} from '@core/persistence/auth'
import { getErrorMessage } from '@core/utils/errorMessage'
import { MIN_PASSWORD_LENGTH } from '@core/utils/passwordPolicy'
import { useNavigate } from '../lib/routing'
import { t as translateNow, useT } from '@admin/i18n'
import panelStyles from '../AdminEntry.module.css'
import styles from './AdminPreAuthForm.module.css'
import { PreAuthPanel } from './PreAuthPanel'

const DEFAULT_PUBLIC_SITE: CmsPublicSite = { name: null, faviconUrl: null }

/**
 * Read the token once and take it out of the address bar, so it does not
 * stay in the tab's history or get copied along with the URL.
 */
function takeTokenFromLocation(): string {
  const url = new URL(window.location.href)
  const token = url.searchParams.get('token') ?? ''
  if (token) {
    url.searchParams.delete('token')
    window.history.replaceState(window.history.state, '', url)
  }
  return token
}

type LinkState = 'checking' | 'valid' | 'invalid' | 'done'

/**
 * `/admin/reset-password?token=…` — the page a password reset email opens.
 * Shown whether or not the browser is signed in: the link is the proof.
 */
export default function PasswordResetPage() {
  const t = useT()
  const navigate = useNavigate()
  const [token] = useState(takeTokenFromLocation)
  const [publicSite, setPublicSite] = useState(DEFAULT_PUBLIC_SITE)
  const [linkState, setLinkState] = useState<LinkState>(token ? 'checking' : 'invalid')
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const passwordId = useId()
  const repeatId = useId()

  useEffect(() => {
    let cancelled = false
    // The brand row is decoration: without it the default mark stays.
    getCmsPublicSite().then((site) => { if (!cancelled) setPublicSite(site) }, () => undefined)
    if (token) {
      checkCmsPasswordResetToken(token).then(
        (valid) => { if (!cancelled) setLinkState(valid ? 'valid' : 'invalid') },
        (err: unknown) => {
          if (cancelled) return
          // The check itself failed (rate limit, network): let them try the form.
          console.error('[PasswordResetPage] reset link check failed:', err)
          setLinkState('valid')
        },
      )
    }
    return () => { cancelled = true }
  }, [token])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(t('preauth.passwordTooShort', { min: MIN_PASSWORD_LENGTH }))
      return
    }
    if (password !== repeat) {
      setError(t('preauth.passwordsMismatch'))
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await confirmCmsPasswordReset({ token, password })
      setLinkState('done')
    } catch (err) {
      setError(getErrorMessage(err, translateNow('preauth.passwordChangeFailed')))
    } finally {
      setSubmitting(false)
    }
  }

  const toSignIn = (
    <Button variant="secondary" size="md" fullWidth onClick={() => navigate('/admin/dashboard')}>
      {t('preauth.backToSignIn')}
    </Button>
  )

  return (
    <PreAuthPanel publicSite={publicSite} title={t('preauth.forgotTitle')}>
      {linkState === 'checking' && <p className={styles.note} role="status">{t('preauth.checkingLink')}</p>}

      {linkState === 'invalid' && (
        <div className={styles.form}>
          <p className={styles.note} role="alert" data-testid="admin-reset-invalid">
            {t('preauth.resetInvalid')}
          </p>
          {toSignIn}
        </div>
      )}

      {linkState === 'done' && (
        <div className={styles.form}>
          <p className={styles.note} role="status" data-testid="admin-reset-done">
            {t('preauth.resetDone')}
          </p>
          <Button variant="primary" size="md" fullWidth onClick={() => navigate('/admin/dashboard')}>
            {t('preauth.signIn')}
          </Button>
        </div>
      )}

      {linkState === 'valid' && (
        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.field} htmlFor={passwordId}>
            <span>{t('preauth.newPassword')}</span>
            <Input
              id={passwordId}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={MIN_PASSWORD_LENGTH}
              type="password"
              autoComplete="new-password"
            />
          </label>

          <label className={styles.field} htmlFor={repeatId}>
            <span>{t('preauth.repeatNewPassword')}</span>
            <Input
              id={repeatId}
              value={repeat}
              onChange={(event) => setRepeat(event.target.value)}
              required
              type="password"
              autoComplete="new-password"
            />
          </label>

          {error && (
            <p role="alert" className={panelStyles.error}>
              {error}
            </p>
          )}

          <Button variant="primary" size="md" type="submit" fullWidth busy={submitting}>
            {t('preauth.changePassword')}
          </Button>
        </form>
      )}
    </PreAuthPanel>
  )
}
