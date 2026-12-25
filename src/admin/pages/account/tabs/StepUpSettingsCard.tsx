import { useId, useState } from 'react'
import { Button } from '@ui/components/Button'
import type { CmsStepUpAuthMode, CmsStepUpWindowMinutes } from '@core/persistence'
import { updateCurrentUserStepUpSettings } from '@core/persistence'
import { Select } from '@ui/components/Select'
import { Switch } from '@ui/components/Switch'
import { AccountRow } from './AccountRow'
import { type AccountSecurityProps, reportSecurityError, reportSecuritySuccess } from './securityFeedback'
import { isStepUpCancelled } from './securityErrors'
import styles from '../AccountPage.module.css'
import { getErrorMessage } from '@core/utils/errorMessage'
import { t as translateNow, useT } from '@admin/i18n'

const STEP_UP_WINDOW_VALUES = ['5', '15', '30', '60'] as const

function parseStepUpWindowMinutes(value: string): CmsStepUpWindowMinutes | null {
  if (value === '5') return 5
  if (value === '15') return 15
  if (value === '30') return 30
  if (value === '60') return 60
  return null
}

async function updateStepUpSettings(
  input: {
    mode: CmsStepUpAuthMode
    windowMinutes: CmsStepUpWindowMinutes
  },
  props: AccountSecurityProps,
): Promise<void> {
  const { runStepUp, setSessionUser, setBusy } = props
  try {
    const updated = await runStepUp(() => updateCurrentUserStepUpSettings(input))
    setSessionUser(updated)
    reportSecuritySuccess(
      updated.stepUpAuthMode === 'required'
        ? translateNow('account.stepUp.updatedOn', { minutes: updated.stepUpWindowMinutes })
        : translateNow('account.stepUp.updatedOff'),
    )
  } catch (err) {
    if (!isStepUpCancelled(err)) {
      reportSecurityError(getErrorMessage(err, translateNow('account.stepUp.updateFailed')))
    }
  } finally {
    setBusy(null)
  }
}

export function StepUpSettingsCard(props: AccountSecurityProps) {
  const t = useT()
  const { user, busy, setBusy } = props
  const [editing, setEditing] = useState(false)
  const controlsId = useId()
  const stepUpEnabled = user.stepUpAuthMode === 'required'
  const stepUpStatus = stepUpEnabled
    ? t('account.stepUp.statusOn', { minutes: user.stepUpWindowMinutes })
    : t('common.off')
  const windowOptions = STEP_UP_WINDOW_VALUES.map((value) => ({
    value,
    label: t('account.stepUp.minutes', { count: Number(value) }),
  }))

  async function handleModeChange(checked: boolean): Promise<void> {
    if (busy) return
    const mode: CmsStepUpAuthMode = checked ? 'required' : 'disabled'
    if (mode === user.stepUpAuthMode) return
    setBusy('step-up')
    await updateStepUpSettings({ mode, windowMinutes: user.stepUpWindowMinutes }, props)
  }

  async function handleWindowChange(value: string): Promise<void> {
    if (busy) return
    const windowMinutes = parseStepUpWindowMinutes(value)
    if (windowMinutes === null || windowMinutes === user.stepUpWindowMinutes) return
    setBusy('step-up-window')
    await updateStepUpSettings({ mode: user.stepUpAuthMode, windowMinutes }, props)
  }

  return (
    <div data-testid="security-step-up-card">
      <AccountRow
        title={t('account.stepUp.title')}
        status={stepUpStatus}
        action={
          <Button
            variant="secondary"
            size="md"
            aria-label={t('account.stepUp.editLabel')}
            aria-expanded={editing}
            aria-controls={editing ? controlsId : undefined}
            onClick={() => setEditing(!editing)}
          >
            {editing ? t('common.done') : t('common.edit')}
          </Button>
        }
      />
      {editing && (
        <div id={controlsId} className={styles.policyEditor}>
          <p className={styles.secondaryText}>{t('account.stepUp.description')}</p>
          <div className={styles.stepUpControls}>
            <div className={styles.switchControl}>
              <Switch
                checked={stepUpEnabled}
                disabled={busy !== null}
                switchSize="sm"
                onCheckedChange={(checked) => void handleModeChange(checked)}
                aria-label={t('account.stepUp.requireLabel')}
                data-testid="security-step-up-toggle"
              />
              <span>{stepUpEnabled ? t('account.stepUp.required') : t('common.disabled')}</span>
            </div>
            <Select
              value={String(user.stepUpWindowMinutes)}
              options={windowOptions}
              fieldSize="sm"
              disabled={busy !== null || !stepUpEnabled}
              aria-label={t('account.stepUp.windowLabel')}
              data-testid="security-step-up-window"
              onChange={(event) => void handleWindowChange(event.currentTarget.value)}
            />
          </div>
        </div>
      )}
    </div>
  )
}
