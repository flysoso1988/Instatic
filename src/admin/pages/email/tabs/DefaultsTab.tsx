/** Defaults: which connector the site sends through, and who its email is from. */
import { Alert } from '@ui/components/Alert'
import { useId, useState } from 'react'
import { StepUpCancelledMessage, useStepUp } from '@admin/shared/StepUp'
import { WorkspaceSection } from '@admin/shared/SettingsWorkspace/WorkspaceSection'
import ws from '@admin/shared/SettingsWorkspace/SettingsWorkspace.module.css'
import { t as translateNow, useT, type TranslationKey } from '@admin/i18n'
import { Button } from '@ui/components/Button'
import { Input } from '@ui/components/Input'
import { Select } from '@ui/components/Select'
import { pushToast } from '@ui/components/Toast'
import { ArrowRightIcon } from 'pixel-art-icons/icons/arrow-right'
import { MAIL_ADDRESS_PATTERN, type MailDefaults, type MailOverview } from '@core/mail'
import { saveCmsMailDefaults } from '@core/persistence'
import { getErrorMessage } from '@core/utils/errorMessage'
import { connectorEndpoint } from '../connectorCatalog'
import styles from '../EmailPage.module.css'

const ADDRESS_RE = new RegExp(MAIL_ADDRESS_PATTERN)

const MODE_KEYS: Record<MailOverview['mode'], { title: TranslationKey; body: TranslationKey }> = {
  send: {
    title: 'email.defaults.modes.send.title',
    body: 'email.defaults.modes.send.body',
  },
  capture: {
    title: 'email.defaults.modes.capture.title',
    body: 'email.defaults.modes.capture.body',
  },
  off: {
    title: 'email.defaults.modes.off.title',
    body: 'email.defaults.modes.off.body',
  },
}

/** The first thing stopping a save, or null. */
function problem(form: MailDefaults): TranslationKey | null {
  if (form.fromAddress !== '' && !ADDRESS_RE.test(form.fromAddress)) return 'email.defaults.problems.sender'
  if (form.replyTo !== '' && !ADDRESS_RE.test(form.replyTo)) return 'email.defaults.problems.replyTo'
  return null
}

export function DefaultsTab({
  overview,
  error,
  onChanged,
  onNavigateToConnectors,
}: {
  overview: MailOverview | null
  error: string | null
  onChanged: () => void
  onNavigateToConnectors: () => void
}) {
  const t = useT()
  const { runStepUp } = useStepUp()
  const ids = { connector: useId(), name: useId(), address: useId(), reply: useId() }
  const [form, setForm] = useState<MailDefaults | null>(null)
  const [seededFrom, setSeededFrom] = useState<MailDefaults | null>(null)
  if (overview && overview.defaults !== seededFrom) {
    setSeededFrom(overview.defaults)
    setForm(overview.defaults)
  }
  const [saving, setSaving] = useState(false)

  if (error) return <Alert tone="danger">{error}</Alert>
  if (!overview || !form) return <div className={ws.emptyState}>{t('common.loading')}</div>

  const saved = overview.defaults
  const dirty = (Object.keys(saved) as Array<keyof MailDefaults>).some((key) => form[key] !== saved[key])
  const invalid = problem(form)
  const mode = MODE_KEYS[overview.mode]

  function set<K extends keyof MailDefaults>(key: K, value: MailDefaults[K]) {
    setForm((current) => (current ? { ...current, [key]: value } : current))
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault()
    if (!form) return
    setSaving(true)
    try {
      await runStepUp(() => saveCmsMailDefaults({
        ...form,
        fromAddress: form.fromAddress.trim(),
        fromName: form.fromName.trim(),
        replyTo: form.replyTo.trim(),
      }))
      onChanged()
      pushToast({ kind: 'success', title: translateNow('email.defaults.saved') })
    } catch (err) {
      if (err instanceof Error && err.message === StepUpCancelledMessage) return
      console.error('[DefaultsTab] save failed:', err)
      pushToast({
        kind: 'error',
        title: translateNow('email.defaults.saveFailed'),
        body: getErrorMessage(err, translateNow('email.unknownError')),
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <WorkspaceSection title={t('email.defaults.title')}>
      <div className={styles.defaultsLayout}>
        {overview.connectors.length === 0 ? (
          <div className={styles.defaultsEmpty}>
            <h2>{t('email.defaults.emptyTitle')}</h2>
            <p>{t('email.defaults.emptyBody')}</p>
            <Button type="button" variant="primary" size="md" onClick={onNavigateToConnectors}>
              <span>{t('email.defaults.addConnector')}</span>
              <ArrowRightIcon size={13} aria-hidden="true" />
            </Button>
          </div>
        ) : (
          <form className={styles.defaultsForm} onSubmit={(event) => void handleSave(event)}>
            <div className={ws.providerSetupField}>
              <label htmlFor={ids.connector}>{t('email.defaults.sendThrough')}</label>
              <div>
                <Select
                  id={ids.connector}
                  value={form.defaultConnectorId ?? ''}
                  onChange={(event) => set('defaultConnectorId', event.currentTarget.value || null)}
                >
                  <option value="">{t('email.defaults.noConnector')}</option>
                  {overview.connectors.map((connector) => (
                    <option key={connector.id} value={connector.id}>
                      {connector.label} ({connectorEndpoint(connector)})
                    </option>
                  ))}
                </Select>
                <p>{t('email.defaults.sendThroughHint')}</p>
              </div>
            </div>

            <div className={ws.providerSetupField}>
              <label htmlFor={ids.name}>{t('email.defaults.senderName')}<span>{t('email.common.optional')}</span></label>
              <div>
                <Input id={ids.name} value={form.fromName} onChange={(event) => set('fromName', event.currentTarget.value)} placeholder={t('email.defaults.senderNamePlaceholder')} />
                <p>{t('email.defaults.senderNameHint')}</p>
              </div>
            </div>

            <div className={ws.providerSetupField}>
              <label htmlFor={ids.address}>{t('email.defaults.senderAddress')}</label>
              <div>
                <Input id={ids.address} type="email" value={form.fromAddress} onChange={(event) => set('fromAddress', event.currentTarget.value)} placeholder="hello@example.com" autoComplete="off" />
                <p>{t('email.defaults.senderAddressHint')}</p>
              </div>
            </div>

            <div className={ws.providerSetupField}>
              <label htmlFor={ids.reply}>{t('email.defaults.replyTo')}<span>{t('email.common.optional')}</span></label>
              <div>
                <Input id={ids.reply} type="email" value={form.replyTo} onChange={(event) => set('replyTo', event.currentTarget.value)} placeholder="support@example.com" autoComplete="off" />
                <p>{t('email.defaults.replyToHint')}</p>
              </div>
            </div>

            <div className={styles.defaultsActions}>
              {invalid && <span role="alert" className={styles.warning}>{t(invalid)}</span>}
              <Button type="submit" variant="primary" size="md" disabled={!dirty || invalid !== null} busy={saving}>
                {t('email.defaults.save')}
              </Button>
            </div>
          </form>
        )}
        <aside className={styles.deliveryStatus} aria-label={t('email.defaults.deliveryStatus')}>
          <div className={styles.modeTile} data-mode={overview.mode} role="status">
            <span className={styles.modeDot} aria-hidden="true" />
            <div>
              <p className={styles.modeTitle}>{t(mode.title)}</p>
              <p className={styles.modeBody}>{t(mode.body)}</p>
            </div>
          </div>

          {!overview.publicOrigin && (
            <Alert tone="warning" role="status">
              <strong>{t('email.defaults.publicOriginTitle')}</strong> {t('email.defaults.publicOriginBefore')}{' '}
              <code>PUBLIC_ORIGIN</code> {t('email.defaults.publicOriginAfterSetting')}{' '}
              <code>https://example.com</code>{t('email.defaults.publicOriginAfterExample')}
            </Alert>
          )}
        </aside>
      </div>
    </WorkspaceSection>
  )
}
