/**
 * The "add a connector" panel: one form per connector kind.
 *
 * One-key providers ask for a name and an API key (Mailgun also for its
 * sending domain). SMTP starts from a picker of well-known services that
 * fills in the server, so most owners only type their login.
 */
import { useId, useState } from 'react'
import { StepUpCancelledMessage, useStepUp } from '@admin/shared/StepUp'
import ws from '@admin/shared/SettingsWorkspace/SettingsWorkspace.module.css'
import { t as translateNow, useT, type TranslationKey } from '@admin/i18n'
import { Button } from '@ui/components/Button'
import { Input } from '@ui/components/Input'
import { Select } from '@ui/components/Select'
import { pushToast } from '@ui/components/Toast'
import { PlusIcon } from 'pixel-art-icons/icons/plus'
import type { MailConnector, MailConnectorInput } from '@core/mail'
import { createCmsMailConnector } from '@core/persistence'
import { getErrorMessage } from '@core/utils/errorMessage'
import { ConnectorGlyph, ConnectorMark } from '../ConnectorMark'
import { looksLikeLocalMailHost, SMTP_PRESETS, type ConnectorSpec, type SmtpPreset } from '../connectorCatalog'
import styles from '../EmailPage.module.css'

const MAILGUN_REGIONS: ReadonlyArray<{ value: string; labelKey: TranslationKey }> = [
  { value: 'us', labelKey: 'email.setup.mailgunRegionUs' },
  { value: 'eu', labelKey: 'email.setup.mailgunRegionEu' },
]

/** Password managers must not offer to save or fill a provider secret. */
const SECRET_INPUT_PROPS = {
  type: 'password',
  autoComplete: 'new-password',
  'data-1p-ignore': 'true',
  'data-lpignore': 'true',
  'data-form-type': 'other',
} as const

export function ConnectorSetupPanel({
  spec,
  privateHostsAllowed,
  onCreated,
}: {
  spec: ConnectorSpec
  privateHostsAllowed: boolean
  onCreated: (connector: MailConnector) => void
}) {
  const t = useT()
  return (
    <article className={styles.connectorSetup} aria-labelledby="connector-setup-title">
      <header className={styles.setupHeading}>
        <ConnectorMark logo={spec.logo} size="lg" />
        <div>
          <h2 id="connector-setup-title">{t('email.setup.connectTitle', { provider: spec.label })}</h2>
          <p>{t(spec.descriptionKey)}</p>
        </div>
      </header>

      <section className={ws.providerSetupFormSection}>
        <div className={ws.detailSectionHeader}>
          <div>
            <h3>{t('email.setup.connectionDetails')}</h3>
            <p>{t('email.setup.secretEncrypted', { secret: t(spec.secretNameKey) })}</p>
          </div>
        </div>
        <AddConnectorForm spec={spec} privateHostsAllowed={privateHostsAllowed} onCreated={onCreated} />
      </section>
    </article>
  )
}

function AddConnectorForm({
  spec,
  privateHostsAllowed,
  onCreated,
}: {
  spec: ConnectorSpec
  privateHostsAllowed: boolean
  onCreated: (connector: MailConnector) => void
}) {
  const t = useT()
  const { runStepUp } = useStepUp()
  const ids = {
    label: useId(), host: useId(), port: useId(), username: useId(), region: useId(), key: useId(),
    domain: useId(), mailgunRegion: useId(), secret: useId(), presets: useId(),
  }
  // The name starts as the service's own, so a one-key connector is one field to fill.
  const [label, setLabel] = useState(spec.kind === 'smtp' ? '' : spec.label)
  const [labelEdited, setLabelEdited] = useState(false)
  const [preset, setPreset] = useState<SmtpPreset | null>(null)
  const [host, setHost] = useState('')
  const [port, setPort] = useState('587')
  const [username, setUsername] = useState('')
  const [region, setRegion] = useState('')
  const [accessKeyId, setAccessKeyId] = useState('')
  const [domain, setDomain] = useState('')
  const [mailgunRegion, setMailgunRegion] = useState<'us' | 'eu'>('us')
  const [secret, setSecret] = useState('')
  const [busy, setBusy] = useState(false)
  const mailgunRegions = MAILGUN_REGIONS.map(({ value, labelKey }) => ({ value, label: t(labelKey) }))

  function pickPreset(next: SmtpPreset | null) {
    setPreset(next)
    setHost(next?.host ?? '')
    setPort(String(next?.port ?? 587))
    setUsername(next?.username ?? '')
    if (!labelEdited) setLabel(next?.label ?? '')
  }

  function buildInput(): MailConnectorInput {
    const name = label.trim()
    switch (spec.kind) {
      case 'smtp':
        return { kind: 'smtp', label: name, config: { host: host.trim(), port: Number(port), username: username.trim() }, secret }
      case 'ses':
        return { kind: 'ses', label: name, config: { region: region.trim(), accessKeyId: accessKeyId.trim() }, secret }
      case 'mailgun':
        return { kind: 'mailgun', label: name, config: { domain: domain.trim(), region: mailgunRegion }, secret: secret.trim() }
      default:
        return { kind: spec.kind, label: name, config: {}, secret: secret.trim() }
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    try {
      const connector = await runStepUp(() => createCmsMailConnector(buildInput()))
      onCreated(connector)
      pushToast({
        kind: 'success',
        title: translateNow('email.setup.connected', { provider: spec.label }),
        body: translateNow('email.setup.connectedBody'),
      })
    } catch (err) {
      if (err instanceof Error && err.message === StepUpCancelledMessage) return
      console.error('[ConnectorSetup] create failed:', err)
      pushToast({
        kind: 'error',
        title: translateNow('email.setup.connectFailed', { provider: spec.label }),
        body: getErrorMessage(err, translateNow('email.setup.connectFailedBody')),
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className={ws.providerSetupForm} onSubmit={(event) => void handleSubmit(event)}>
      {spec.kind === 'smtp' && (
        <div className={ws.providerSetupField}>
          <label id={ids.presets}>{t('email.setup.mailService')}</label>
          <div>
            <div className={styles.presetRow} role="group" aria-labelledby={ids.presets}>
              {SMTP_PRESETS.map((option) => (
                <Button
                  key={option.id}
                  type="button"
                  variant="secondary"
                  size="md"
                  active={preset?.id === option.id}
                  aria-pressed={preset?.id === option.id}
                  className={styles.presetButton}
                  onClick={() => pickPreset(option)}
                >
                  <ConnectorGlyph logo={option.logo} />
                  <span>{option.label}</span>
                </Button>
              ))}
              <Button
                type="button"
                variant="secondary"
                size="md"
                active={preset === null}
                aria-pressed={preset === null}
                className={styles.presetButton}
                onClick={() => pickPreset(null)}
              >
                <ConnectorGlyph logo={null} />
                <span>{t('email.setup.otherServer')}</span>
              </Button>
            </div>
            <p>{preset ? t('email.setup.presetHint', { provider: preset.label }) : t('email.setup.presetHintEmpty')}</p>
          </div>
        </div>
      )}

      <div className={ws.providerSetupField}>
        <label htmlFor={ids.label}>{t('email.setup.displayLabel')}</label>
        <div>
          <Input
            id={ids.label}
            value={label}
            onChange={(event) => { setLabel(event.currentTarget.value); setLabelEdited(true) }}
            placeholder={t('email.setup.labelPlaceholder', { provider: spec.label })}
            required
          />
          <p>{t('email.setup.labelHint')}</p>
        </div>
      </div>

      {spec.kind === 'smtp' && (
        <>
          <div className={ws.providerSetupField}>
            <label htmlFor={ids.host}>{t('email.setup.host')}</label>
            <div>
              <Input id={ids.host} value={host} onChange={(event) => setHost(event.currentTarget.value)} placeholder="smtp.example.com" pattern="[a-zA-Z0-9.\-]+" spellCheck={false} required />
              <p>
                {!looksLikeLocalMailHost(host)
                  ? t('email.setup.hostHint')
                  : privateHostsAllowed
                    ? t('email.setup.hostLocalAllowed')
                    : t('email.setup.hostLocalDenied')}
              </p>
            </div>
          </div>
          <div className={ws.providerSetupField}>
            <label htmlFor={ids.port}>{t('email.setup.port')}</label>
            <div>
              <Input id={ids.port} value={port} onChange={(event) => setPort(event.currentTarget.value)} inputMode="numeric" pattern="[0-9]{1,5}" required />
              <p>{t('email.setup.portHint')}</p>
            </div>
          </div>
          <div className={ws.providerSetupField}>
            <label htmlFor={ids.username}>{t('email.setup.username')}{!preset && <span>{t('email.common.optional')}</span>}</label>
            <div>
              <Input id={ids.username} value={username} onChange={(event) => setUsername(event.currentTarget.value)} autoComplete="off" spellCheck={false} required={preset !== null} />
              {preset && <p>{t(preset.usernameHintKey)}</p>}
            </div>
          </div>
        </>
      )}

      {spec.kind === 'ses' && (
        <>
          <div className={ws.providerSetupField}>
            <label htmlFor={ids.region}>{t('email.setup.region')}</label>
            <div>
              <Input id={ids.region} value={region} onChange={(event) => setRegion(event.currentTarget.value)} placeholder="eu-central-1" pattern="[a-z]{2}(-[a-z]+)+-[0-9]" spellCheck={false} required />
              <p>{t('email.setup.regionHint')}</p>
            </div>
          </div>
          <div className={ws.providerSetupField}>
            <label htmlFor={ids.key}>{t('email.setup.accessKeyId')}</label>
            <div>
              <Input id={ids.key} value={accessKeyId} onChange={(event) => setAccessKeyId(event.currentTarget.value)} placeholder="AKIA…" pattern="[A-Z0-9]{16,128}" autoComplete="off" spellCheck={false} required />
              <p>{t('email.setup.accessKeyIdHint')}</p>
            </div>
          </div>
        </>
      )}

      {spec.kind === 'mailgun' && (
        <>
          <div className={ws.providerSetupField}>
            <label htmlFor={ids.domain}>{t('email.setup.sendingDomain')}</label>
            <div>
              <Input id={ids.domain} value={domain} onChange={(event) => setDomain(event.currentTarget.value)} placeholder="mg.example.com" pattern="[a-zA-Z0-9]([a-zA-Z0-9.\-]*[a-zA-Z0-9])?" spellCheck={false} required />
              <p>{t('email.setup.sendingDomainHint')}</p>
            </div>
          </div>
          <div className={ws.providerSetupField}>
            <label htmlFor={ids.mailgunRegion}>{t('email.setup.region')}</label>
            <div>
              <Select
                id={ids.mailgunRegion}
                value={mailgunRegion}
                options={mailgunRegions}
                onChange={(event) => setMailgunRegion(event.currentTarget.value === 'eu' ? 'eu' : 'us')}
              />
              <p>{t('email.setup.mailgunRegionHint')}</p>
            </div>
          </div>
        </>
      )}

      <div className={ws.providerSetupField}>
        <label htmlFor={ids.secret}>
          {t(spec.secretLabelKey)}
          {spec.kind === 'smtp' && !preset && <span>{t('email.common.optional')}</span>}
        </label>
        <div>
          <Input
            id={ids.secret}
            value={secret}
            onChange={(event) => setSecret(event.currentTarget.value)}
            required={spec.kind !== 'smtp' || preset !== null}
            {...SECRET_INPUT_PROPS}
          />
          <p>{spec.kind === 'smtp' && preset ? t(preset.passwordHintKey) : t(spec.secretHintKey)}</p>
        </div>
      </div>

      <div className={ws.providerSetupActions}>
        <Button type="submit" variant="primary" size="md" busy={busy}>
          <PlusIcon size={14} aria-hidden="true" />
          <span>{t('email.setup.connectButton', { provider: spec.kind === 'smtp' && preset ? preset.label : spec.label })}</span>
        </Button>
      </div>
    </form>
  )
}
