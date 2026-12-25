import { useEffect, useId, useReducer, useState, type Dispatch, type FormEvent } from 'react'
import {
  disableCurrentUserTotp,
  enableCurrentUserTotp,
  regenerateCurrentUserRecoveryCodes,
  startCurrentUserTotpSetup,
} from '@core/persistence'
import { Button } from '@ui/components/Button'
import { Dialog } from '@ui/components/Dialog'
import { Input } from '@ui/components/Input'
import { CopySolidIcon } from 'pixel-art-icons/icons/copy-solid'
import { AccountRow } from './AccountRow'
import { type AccountSecurityProps, reportSecurityError, reportSecuritySuccess } from './securityFeedback'
import { isStepUpCancelled } from './securityErrors'
import { formatSecurityDate } from './securityFormat'
import styles from '../AccountPage.module.css'
import { getErrorMessage } from '@core/utils/errorMessage'
import { t as translateNow, useT } from '@admin/i18n'

interface TotpSetup {
  secret: string
  otpauthUrl: string
}

interface TotpQrCode {
  otpauthUrl: string
  dataUrl: string
}

interface TotpQrError {
  otpauthUrl: string
  message: string
}

interface MfaState {
  totpSetup: TotpSetup | null
  totpCode: string
  totpQrCode: TotpQrCode | null
  totpQrError: TotpQrError | null
  secretCopied: boolean
  recoveryCodes: string[]
  mfaError: string | null
}

type MfaAction =
  | { type: 'setupStarted'; setup: TotpSetup }
  | { type: 'resetSetup' }
  | { type: 'setTotpCode'; code: string }
  | { type: 'qrRendered'; otpauthUrl: string; dataUrl: string }
  | { type: 'qrFailed'; otpauthUrl: string; message: string }
  | { type: 'copySecretSucceeded' }
  | { type: 'setRecoveryCodes'; recoveryCodes: string[] }
  | { type: 'clearRecoveryCodes' }
  | { type: 'setMfaError'; message: string | null }

const initialMfaState: MfaState = {
  totpSetup: null,
  totpCode: '',
  totpQrCode: null,
  totpQrError: null,
  secretCopied: false,
  recoveryCodes: [],
  mfaError: null,
}

function mfaReducer(state: MfaState, action: MfaAction): MfaState {
  switch (action.type) {
    case 'setupStarted':
      return {
        ...state,
        totpSetup: action.setup,
        totpCode: '',
        totpQrCode: null,
        totpQrError: null,
        secretCopied: false,
        mfaError: null,
      }
    case 'resetSetup':
      return {
        ...state,
        totpSetup: null,
        totpCode: '',
        totpQrCode: null,
        totpQrError: null,
        secretCopied: false,
        mfaError: null,
      }
    case 'setTotpCode':
      return { ...state, totpCode: action.code }
    case 'qrRendered':
      if (state.totpSetup?.otpauthUrl !== action.otpauthUrl) return state
      return {
        ...state,
        totpQrCode: { otpauthUrl: action.otpauthUrl, dataUrl: action.dataUrl },
        totpQrError: null,
      }
    case 'qrFailed':
      if (state.totpSetup?.otpauthUrl !== action.otpauthUrl) return state
      return {
        ...state,
        totpQrError: { otpauthUrl: action.otpauthUrl, message: action.message },
      }
    case 'copySecretSucceeded':
      return { ...state, secretCopied: true }
    case 'setRecoveryCodes':
      return { ...state, recoveryCodes: action.recoveryCodes }
    case 'clearRecoveryCodes':
      return { ...state, recoveryCodes: [] }
    case 'setMfaError':
      return { ...state, mfaError: action.message }
  }
}

async function renderQrCode(
  setup: TotpSetup,
  isCancelled: () => boolean,
  dispatch: Dispatch<MfaAction>,
): Promise<void> {
  try {
    const { renderSVG } = await import('uqr')
    const svg = renderSVG(setup.otpauthUrl, {
      border: 2,
      ecc: 'M',
      blackColor: '#000000',
      whiteColor: '#ffffff',
    })
    if (!isCancelled()) {
      dispatch({
        type: 'qrRendered',
        otpauthUrl: setup.otpauthUrl,
        dataUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
      })
    }
  } catch (err) {
    console.error('[account-security] QR code generation failed:', err)
    if (!isCancelled()) {
      dispatch({
        type: 'qrFailed',
        otpauthUrl: setup.otpauthUrl,
        message: translateNow('account.mfa.qrError'),
      })
    }
  }
}

interface TotpSetupDialogProps {
  state: MfaState
  busy: string | null
  totpCodeId: string
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onCopySecret: () => void
  onCodeChange: (code: string) => void
}

function TotpSetupDialog({
  state,
  busy,
  totpCodeId,
  onClose,
  onSubmit,
  onCopySecret,
  onCodeChange,
}: TotpSetupDialogProps) {
  const t = useT()
  const currentTotpQrDataUrl =
    state.totpSetup && state.totpQrCode?.otpauthUrl === state.totpSetup.otpauthUrl ? state.totpQrCode.dataUrl : null
  const currentTotpQrError =
    state.totpSetup && state.totpQrError?.otpauthUrl === state.totpSetup.otpauthUrl ? state.totpQrError.message : null

  return (
    <Dialog
      open={state.totpSetup !== null}
      onClose={onClose}
      title={t('account.mfa.enableTitle')}
      size="lg"
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={busy === 'mfa-enable'}
            onClick={onClose}
          >
            <span>{t('common.cancel')}</span>
          </Button>
          <Button
            type="submit"
            form="security-mfa-form"
            variant="primary"
            size="sm"
            disabled={busy === 'mfa-enable' || state.totpCode.trim().length < 6}
            data-testid="security-mfa-submit"
          >
            <span>{busy === 'mfa-enable' ? t('account.mfa.enabling') : t('account.mfa.enableSubmit')}</span>
          </Button>
        </>
      }
    >
      {state.totpSetup && (
        <form id="security-mfa-form" className={styles.dialogFields} onSubmit={onSubmit}>
          <div className={styles.mfaSetupGrid}>
            <div className={styles.qrPanel}>
              <div className={styles.qrFrame} aria-live="polite">
                {currentTotpQrDataUrl ? (
                  <img
                    src={currentTotpQrDataUrl}
                    alt={t('account.mfa.qrAlt')}
                    data-testid="security-mfa-qr-code"
                  />
                ) : (
                  <span className={styles.qrPlaceholder}>
                    {currentTotpQrError ? t('account.mfa.qrUnavailable') : t('account.mfa.qrRendering')}
                  </span>
                )}
              </div>
              {currentTotpQrError && <p className={styles.error} role="alert">{currentTotpQrError}</p>}
            </div>

            <div className={styles.mfaSetupContent}>
              <div className={styles.mfaStep}>
                <h3>{t('account.mfa.scanQr')}</h3>
                <p className={styles.secondaryText}>
                  {t('account.mfa.scanQrBody')}
                </p>
              </div>

              <div className={styles.secretBox}>
                <span className={styles.dialogLabel}>{t('account.mfa.manualKey')}</span>
                <code data-testid="security-mfa-secret">{state.totpSetup.secret}</code>
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  onClick={onCopySecret}
                  data-testid="security-mfa-copy-secret"
                >
                  <CopySolidIcon size={12} aria-hidden="true" />
                  <span>{state.secretCopied ? t('account.mfa.copied') : t('account.mfa.copyKey')}</span>
                </Button>
              </div>

              <a className={styles.authenticatorLink} href={state.totpSetup.otpauthUrl}>
                {t('account.mfa.openAuthenticator')}
              </a>

              <div className={styles.dialogField}>
                <label htmlFor={totpCodeId} className={styles.dialogLabel}>{t('account.mfa.authCode')}</label>
                <Input
                  id={totpCodeId}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={state.totpCode}
                  onChange={(event) => onCodeChange(event.currentTarget.value)}
                  data-testid="security-mfa-code"
                />
              </div>
            </div>
          </div>
          {state.mfaError && <p className={styles.error} role="alert">{state.mfaError}</p>}
        </form>
      )}
    </Dialog>
  )
}

interface RecoveryCodesDialogProps {
  recoveryCodes: string[]
  onClose: () => void
}

function RecoveryCodesDialog({ recoveryCodes, onClose }: RecoveryCodesDialogProps) {
  const t = useT()
  return (
    <Dialog
      open={recoveryCodes.length > 0}
      onClose={onClose}
      title={t('account.mfa.recoveryCodes')}
      size="md"
      footer={
        <Button type="button" variant="primary" size="sm" onClick={onClose}>
          <span>{t('common.done')}</span>
        </Button>
      }
    >
      <div className={styles.dialogFields}>
        <p className={styles.secondaryText}>
          {t('account.mfa.recoverySave')}
        </p>
        <div className={styles.recoveryGrid}>
          {recoveryCodes.map((code) => (
            <code key={code}>{code}</code>
          ))}
        </div>
      </div>
    </Dialog>
  )
}

export function MfaSettingsCards({
  user,
  busy,
  runStepUp,
  setSessionUser,
  setBusy,
}: AccountSecurityProps) {
  const t = useT()
  const [state, dispatch] = useReducer(mfaReducer, initialMfaState)
  const totpCodeId = useId()

  const [managing, setManaging] = useState(false)

  const recoveryStatus = user.mfaEnabled
    ? t('account.mfa.recoveryCodesRemaining', { count: user.mfaRecoveryCodesRemaining })
    : t('account.mfa.recoveryCodesUnavailable')

  useEffect(() => {
    if (!state.totpSetup) return undefined

    const setup = state.totpSetup
    let cancelled = false

    void renderQrCode(setup, () => cancelled, dispatch)
    return () => { cancelled = true }
  }, [state.totpSetup])

  async function handleCopySecret(): Promise<void> {
    if (!state.totpSetup) return
    dispatch({ type: 'setMfaError', message: null })
    if (!navigator.clipboard?.writeText) {
      dispatch({ type: 'setMfaError', message: translateNow('account.mfa.clipboardUnavailable') })
      return
    }

    try {
      await navigator.clipboard.writeText(state.totpSetup.secret)
      dispatch({ type: 'copySecretSucceeded' })
    } catch (err) {
      console.error('[account-security] Copy MFA setup key failed:', err)
      dispatch({ type: 'setMfaError', message: translateNow('account.mfa.copyFailed') })
    }
  }

  async function handleStartMfa(): Promise<void> {
    if (busy) return
    setBusy('mfa-start')
    dispatch({ type: 'setMfaError', message: null })
    try {
      const setup = await runStepUp(() => startCurrentUserTotpSetup())
      dispatch({ type: 'setupStarted', setup })
    } catch (err) {
      if (!isStepUpCancelled(err)) {
        reportSecurityError(getErrorMessage(err, translateNow('account.mfa.startFailed')))
      }
    } finally {
      setBusy(null)
    }
  }

  async function handleEnableMfa(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    const setup = state.totpSetup
    if (busy || !setup) return
    setBusy('mfa-enable')
    dispatch({ type: 'setMfaError', message: null })
    try {
      const result = await runStepUp(() => enableCurrentUserTotp({ secret: setup.secret, code: state.totpCode }))
      setSessionUser(result.user)
      dispatch({ type: 'resetSetup' })
      dispatch({ type: 'setRecoveryCodes', recoveryCodes: result.recoveryCodes })
      reportSecuritySuccess(translateNow('account.mfa.enabledToast'))
    } catch (err) {
      if (!isStepUpCancelled(err)) {
        dispatch({ type: 'setMfaError', message: getErrorMessage(err, translateNow('account.mfa.enableFailed')) })
      }
    } finally {
      setBusy(null)
    }
  }

  async function handleDisableMfa(): Promise<void> {
    if (busy) return
    setBusy('mfa-disable')
    try {
      const updated = await runStepUp(() => disableCurrentUserTotp())
      setSessionUser(updated)
      dispatch({ type: 'clearRecoveryCodes' })
      setManaging(false)
      reportSecuritySuccess(translateNow('account.mfa.disabledToast'))
    } catch (err) {
      if (!isStepUpCancelled(err)) {
        reportSecurityError(getErrorMessage(err, translateNow('account.mfa.disableFailed')))
      }
    } finally {
      setBusy(null)
    }
  }

  async function handleRegenerateRecoveryCodes(): Promise<void> {
    if (busy || !user.mfaEnabled) return
    setBusy('recovery')
    try {
      const result = await runStepUp(() => regenerateCurrentUserRecoveryCodes())
      setSessionUser(result.user)
      dispatch({ type: 'setRecoveryCodes', recoveryCodes: result.recoveryCodes })
      reportSecuritySuccess(translateNow('account.mfa.regeneratedToast'))
    } catch (err) {
      if (!isStepUpCancelled(err)) {
        reportSecurityError(getErrorMessage(err, translateNow('account.mfa.regenerateFailed')))
      }
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <AccountRow
        testId="security-mfa-card"
        title={t('account.mfa.title')}
        status={user.mfaEnabled ? t('common.on') : t('common.off')}
        statusActive={user.mfaEnabled}
        action={
          user.mfaEnabled ? (
            <Button
              type="button"
              variant="secondary"
              size="md"
              disabled={busy !== null}
              aria-label={t('account.mfa.manageLabel')}
              onClick={() => setManaging(true)}
            >
              {t('account.mfa.manage')}
            </Button>
          ) : (
            <Button
              type="button"
              variant="secondary"
              size="md"
              disabled={busy !== null}
              onClick={() => void handleStartMfa()}
              data-testid="security-mfa-enable"
            >
              <span>{busy === 'mfa-start' ? t('account.mfa.starting') : t('account.mfa.enable')}</span>
            </Button>
          )
        }
      />
      <AccountRow
        testId="security-recovery-card"
        title={t('account.mfa.recoveryCodes')}
        status={recoveryStatus}
        action={
          <Button
            type="button"
            variant="secondary"
            size="md"
            disabled={busy !== null || !user.mfaEnabled}
            onClick={() => void handleRegenerateRecoveryCodes()}
            data-testid="security-recovery-regenerate"
          >
            <span>{busy === 'recovery' ? t('account.mfa.generating') : t('account.mfa.generateCodes')}</span>
          </Button>
        }
      />

      <Dialog
        open={managing}
        title={t('account.mfa.title')}
        onClose={() => { if (!busy) setManaging(false) }}
        footer={
          <>
            <Button variant="secondary" size="sm" disabled={busy !== null} onClick={() => setManaging(false)}>{t('common.close')}</Button>
            <Button variant="secondary" tone="danger" size="sm" disabled={busy !== null} onClick={() => void handleDisableMfa()} data-testid="security-mfa-disable">
              {busy === 'mfa-disable' ? t('account.mfa.disabling') : t('account.mfa.disable')}
            </Button>
          </>
        }
      >
        <p className={styles.secondaryText}>
          {user.mfaEnabledAt ? t('account.mfa.enabledOn', { date: formatSecurityDate(user.mfaEnabledAt) }) : ''}
          {t('account.mfa.manageBody')}
        </p>
      </Dialog>
      <TotpSetupDialog
        state={state}
        busy={busy}
        totpCodeId={totpCodeId}
        onClose={() => dispatch({ type: 'resetSetup' })}
        onSubmit={(event) => void handleEnableMfa(event)}
        onCopySecret={() => void handleCopySecret()}
        onCodeChange={(code) => dispatch({ type: 'setTotpCode', code })}
      />
      <RecoveryCodesDialog
        recoveryCodes={state.recoveryCodes}
        onClose={() => dispatch({ type: 'clearRecoveryCodes' })}
      />
    </>
  )
}
