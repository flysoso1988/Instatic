/** Connectors in the shared master-detail workspace: the accounts mail is sent through. */
import { Alert } from '@ui/components/Alert'
import { useId, useState } from 'react'
import { useCurrentAdminUser } from '@admin/sessionContext'
import { StepUpCancelledMessage, useStepUp } from '@admin/shared/StepUp'
import { WorkspaceChoice, WorkspaceChoices } from '@admin/shared/SettingsWorkspace/WorkspaceChoices'
import layout from '@admin/shared/SettingsWorkspace/WorkspaceSection.module.css'
import { WorkspaceSection } from '@admin/shared/SettingsWorkspace/WorkspaceSection'
import ws from '@admin/shared/SettingsWorkspace/SettingsWorkspace.module.css'
import { Button } from '@ui/components/Button'
import { Dialog } from '@ui/components/Dialog'
import { Input } from '@ui/components/Input'
import { pushToast } from '@ui/components/Toast'
import { t as translateNow, useFormat, useT } from '@admin/i18n'
import { ArrowRightIcon } from 'pixel-art-icons/icons/arrow-right'
import { SendSolidIcon } from 'pixel-art-icons/icons/send-solid'
import { TrashSolidIcon } from 'pixel-art-icons/icons/trash-solid'
import {
  MAIL_ADDRESS_PATTERN,
  type MailConnector,
  type MailConnectorKind,
  type MailOverview,
} from '@core/mail'
import {
  deleteCmsMailConnector,
  setCmsMailConnectorSecret,
  testCmsMailConnector,
} from '@core/persistence'
import { getErrorMessage } from '@core/utils/errorMessage'
import { ConnectorMark } from '../ConnectorMark'
import { CONNECTOR_SPECS, connectorLogo, getConnectorSpec } from '../connectorCatalog'
import { ConnectorSetupPanel } from './ConnectorSetup'
import styles from '../EmailPage.module.css'

const ADDRESS_RE = new RegExp(MAIL_ADDRESS_PATTERN)

const DATE_TIME_OPTIONS: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
}

type Selection = { kind: 'connector'; id: string } | { kind: 'add'; connectorKind: MailConnectorKind }

function isCancelledStepUp(err: unknown): boolean {
  return err instanceof Error && err.message === StepUpCancelledMessage
}

export function ConnectorsTab({
  overview,
  loading,
  error,
  onChanged,
  onNavigateToDefaults,
}: {
  overview: MailOverview | null
  loading: boolean
  error: string | null
  onChanged: () => void
  onNavigateToDefaults: () => void
}) {
  const t = useT()
  const { runStepUp } = useStepUp()
  const [selection, setSelection] = useState<Selection | null>(null)
  const [removeCandidate, setRemoveCandidate] = useState<MailConnector | null>(null)
  const [removing, setRemoving] = useState(false)

  const connectors = overview?.connectors ?? []
  const effective: Selection =
    selection ?? (connectors[0] ? { kind: 'connector', id: connectors[0].id } : { kind: 'add', connectorKind: CONNECTOR_SPECS[0].kind })
  const selected = effective.kind === 'connector'
    ? connectors.find((connector) => connector.id === effective.id)
    : undefined
  // A selected connector that has since been removed falls back to the setup panel.
  const addKind = effective.kind === 'add' ? effective.connectorKind : selected ? null : CONNECTOR_SPECS[0].kind

  async function handleRemove(connector: MailConnector) {
    setRemoving(true)
    try {
      await runStepUp(() => deleteCmsMailConnector(connector.id))
      setRemoveCandidate(null)
      setSelection(null)
      onChanged()
      pushToast({ kind: 'success', title: translateNow('email.connectors.removed', { label: connector.label }) })
    } catch (err) {
      if (isCancelledStepUp(err)) return
      console.error('[ConnectorsTab] remove failed:', err)
      pushToast({ kind: 'error', title: translateNow('email.connectors.removeFailed'), body: getErrorMessage(err, translateNow('email.unknownError')) })
    } finally {
      setRemoving(false)
    }
  }

  return (
    <WorkspaceSection title={t('email.connectors.title')}>
      {error && <Alert tone="danger">{error}</Alert>}
      {(loading || connectors.length > 0) && (
        <WorkspaceChoices title={t('email.connectors.connected')}>
          {loading && connectors.length === 0 ? (
            <p className={ws.settingsBrowserEmpty}>{t('email.connectors.loading')}</p>
          ) : (
            connectors.map((connector) => {
              const active = effective.kind === 'connector' && effective.id === connector.id
              const healthy = !connector.secretNeedsReentry && connector.lastError === null
              const isDefault = overview?.defaults.defaultConnectorId === connector.id
              return (
                <WorkspaceChoice
                  key={connector.id}
                  icon={<ConnectorMark logo={connectorLogo(connector)} size="sm" />}
                  label={connector.label}
                  description={<>
                    <span className={healthy ? ws.healthDot : ws.warningDot} />
                    {healthy ? (isDefault ? t('email.status.sendingThrough') : getConnectorSpec(connector.kind).label) : t('email.status.needsAttention')}
                  </>}
                  active={active}
                  onSelect={() => setSelection({ kind: 'connector', id: connector.id })}
                />
              )
            })
          )}
        </WorkspaceChoices>
      )}

      <WorkspaceChoices title={t('email.connectors.addTitle')}>
        {CONNECTOR_SPECS.map((spec) => {
          const active = addKind === spec.kind
          return (
            <WorkspaceChoice
              key={spec.kind}
              icon={<ConnectorMark logo={spec.logo} size="sm" />}
              label={spec.label}
              description={t(spec.shortLabelKey)}
              active={active}
              onSelect={() => setSelection({ kind: 'add', connectorKind: spec.kind })}
            />
          )
        })}
      </WorkspaceChoices>

      <div className={layout.detailCard}>
        {selected && overview ? (
          <ConnectorDetail
            key={selected.id}
            connector={selected}
            overview={overview}
            onChanged={onChanged}
            onRemove={() => setRemoveCandidate(selected)}
            onNavigateToDefaults={onNavigateToDefaults}
          />
        ) : addKind ? (
          <ConnectorSetupPanel
            key={addKind}
            spec={getConnectorSpec(addKind)}
            privateHostsAllowed={overview?.privateHostsAllowed ?? false}
            onCreated={(connector) => {
              setSelection({ kind: 'connector', id: connector.id })
              onChanged()
            }}
          />
        ) : null}
      </div>

      {removeCandidate && (
        <Dialog
          open
          onClose={() => setRemoveCandidate(null)}
          title={t('email.connectors.removeTitle')}
          size="sm"
          footer={(
            <>
              <Button type="button" variant="secondary" size="sm" onClick={() => setRemoveCandidate(null)} disabled={removing}>
                {t('common.cancel')}
              </Button>
              <Button type="button" variant="destructive" size="sm" onClick={() => void handleRemove(removeCandidate)} busy={removing}>
                <TrashSolidIcon size={13} aria-hidden="true" />
                <span>{t('email.connectors.removeButton')}</span>
              </Button>
            </>
          )}
        >
          <p className={ws.removeDialogCopy}>
            {t('email.connectors.removeBodyBefore')}<strong>{removeCandidate.label}</strong>{t('email.connectors.removeBodyAfter')}
            {overview?.defaults.defaultConnectorId === removeCandidate.id
              && t('email.connectors.removeDefaultNote')}
          </p>
        </Dialog>
      )}
    </WorkspaceSection>
  )
}

function ConnectorDetail({
  connector,
  overview,
  onChanged,
  onRemove,
  onNavigateToDefaults,
}: {
  connector: MailConnector
  overview: MailOverview
  onChanged: () => void
  onRemove: () => void
  onNavigateToDefaults: () => void
}) {
  const t = useT()
  const format = useFormat()
  const user = useCurrentAdminUser()
  const { runStepUp } = useStepUp()
  const spec = getConnectorSpec(connector.kind)
  const secretLabel = t(spec.secretLabelKey)
  const secretName = t(spec.secretNameKey)
  const testInputId = useId()
  const secretInputId = useId()
  const [dialog, setDialog] = useState<'test' | 'secret' | null>(null)
  const [testTo, setTestTo] = useState(user?.email ?? '')
  const [testing, setTesting] = useState(false)
  const [testError, setTestError] = useState<string | null>(null)
  const [secret, setSecret] = useState('')
  const [savingSecret, setSavingSecret] = useState(false)

  const isDefault = overview.defaults.defaultConnectorId === connector.id
  const hasSender = overview.defaults.fromAddress !== ''
  const status = connector.secretNeedsReentry
    ? t('email.status.reenterSecret', { secret: secretName })
    : connector.deliveryPaused
      ? t('email.status.deliveryPaused')
      : connector.lastError
        ? t('email.status.lastSendFailed')
      : isDefault ? t('email.status.sendingThrough') : t('email.status.connected')
  const healthy = !connector.secretNeedsReentry && connector.lastError === null

  async function handleTest() {
    setTesting(true)
    setTestError(null)
    try {
      await testCmsMailConnector(connector.id, testTo.trim())
      setDialog(null)
      pushToast({
        kind: 'success',
        title: translateNow('email.test.sentTitle'),
        body: translateNow('email.test.sentBody', { email: testTo.trim() }),
      })
    } catch (err) {
      setTestError(getErrorMessage(err, translateNow('email.connectors.testFailed')))
    } finally {
      setTesting(false)
      onChanged()
    }
  }

  async function handleSaveSecret() {
    setSavingSecret(true)
    try {
      await runStepUp(() => setCmsMailConnectorSecret(connector.id, secret))
      setSecret('')
      setDialog(null)
      onChanged()
      pushToast({ kind: 'success', title: translateNow('email.connectors.secretSaved', { secret: translateNow(spec.secretLabelKey) }) })
    } catch (err) {
      if (isCancelledStepUp(err)) return
      console.error('[ConnectorsTab] secret save failed:', err)
      pushToast({
        kind: 'error',
        title: translateNow('email.connectors.secretSaveFailed', { secret: translateNow(spec.secretNameKey) }),
        body: getErrorMessage(err, translateNow('email.unknownError')),
      })
    } finally {
      setSavingSecret(false)
    }
  }

  return (
    <article className={ws.section} aria-labelledby="connector-detail-title">
      <header className={ws.credentialDetailHeader}>
        <div className={ws.credentialDetailIdentity}>
          <ConnectorMark logo={connectorLogo(connector)} size="lg" />
          <div>
            <div className={ws.credentialTitleRow}>
              <h2 id="connector-detail-title">{connector.label}</h2>
              <span className={healthy ? ws.connectionStatus : ws.connectionStatusWarning}>
                <span className={healthy ? ws.healthDot : ws.warningDot} />
                {status}
              </span>
            </div>
            <p>{spec.label}</p>
          </div>
        </div>
        <div className={styles.headerActions}>
          {!isDefault && (
            <Button type="button" variant="ghost" size="md" onClick={onNavigateToDefaults}>
              {t('email.connectors.useForSending')}
            </Button>
          )}
          {hasSender ? (
            <Button type="button" variant="secondary" size="md" onClick={() => { setTestError(null); setDialog('test') }}>
              <SendSolidIcon size={14} aria-hidden="true" />
              <span>{t('email.actions.sendTest')}</span>
            </Button>
          ) : (
            <Button type="button" variant="secondary" size="md" onClick={onNavigateToDefaults} tooltip={t('email.connectors.testNeedsSender')}>
              <span>{t('email.connectors.setSender')}</span>
              <ArrowRightIcon size={13} aria-hidden="true" />
            </Button>
          )}
        </div>
      </header>

      {connector.secretNeedsReentry && (
        <Alert tone="danger" role="status">
          {t('email.connectors.secretChanged', { secret: secretName })}
        </Alert>
      )}
      {connector.lastError && <Alert tone="danger" role="status">{connector.lastError}</Alert>}
      {connector.deliveryPaused && (
        <Alert tone="danger" role="status">
          {t('email.connectors.paused', { secret: secretName })}
        </Alert>
      )}

      <section className={ws.detailSection}>
        <div className={ws.detailSectionHeader}>
          <div><h3>{t('email.connectors.connection')}</h3></div>
          <Button type="button" variant="ghost" size="sm" onClick={() => setDialog('secret')}>
            {connector.secretNeedsReentry
              ? t('email.connectors.enterSecret', { secret: secretName })
              : t('email.connectors.replaceSecret', { secret: secretName })}
          </Button>
        </div>
        <dl className={ws.connectionDetails}>
          {connector.kind === 'smtp' ? (
            <>
              <DetailRow label={t('email.connectors.host')} value={connector.config.host} code />
              <DetailRow label={t('email.connectors.port')} value={String(connector.config.port)} />
              <DetailRow label={t('email.connectors.security')} value={connector.config.port === 465 ? t('email.connectors.tlsFromStart') : t('email.connectors.starttls')} />
              <DetailRow label={t('email.connectors.username')} value={connector.config.username || t('email.connectors.noUsername')} />
            </>
          ) : connector.kind === 'ses' ? (
            <>
              <DetailRow label={t('email.connectors.region')} value={connector.config.region} code />
              <DetailRow label={t('email.connectors.accessKeyId')} value={connector.config.accessKeyId} code />
            </>
          ) : connector.kind === 'mailgun' ? (
            <>
              <DetailRow label={t('email.connectors.sendingDomain')} value={connector.config.domain} code />
              <DetailRow label={t('email.connectors.region')} value={connector.config.region === 'eu' ? t('email.connectors.regionEu') : t('email.connectors.regionUs')} />
              <DetailRow label={t('email.connectors.sentOver')} value={t('email.connectors.sentOverMailgun')} />
            </>
          ) : (
            <DetailRow label={t('email.connectors.sentOver')} value={t('email.connectors.sentOverApi', { provider: spec.label })} />
          )}
          <DetailRow label={secretLabel} value={connector.hasSecret ? t('email.connectors.secretStored') : t('email.connectors.none')} />
          <DetailRow
            label={t('email.connectors.lastUsed')}
            value={connector.lastUsedAt ? format.date(connector.lastUsedAt, DATE_TIME_OPTIONS) : t('email.connectors.notUsedYet')}
          />
        </dl>
      </section>

      <div className={ws.credentialDangerZone}>
        <Button type="button" variant="ghost" tone="danger" size="sm" onClick={onRemove}>
          <TrashSolidIcon size={14} aria-hidden="true" />
          <span>{t('email.connectors.removeButton')}</span>
        </Button>
        <p>{t('email.connectors.dangerHint')}</p>
      </div>

      {dialog === 'test' && (
        <Dialog
          open
          onClose={() => setDialog(null)}
          title={t('email.test.dialogTitle')}
          size="sm"
          footer={(
            <>
              <Button type="button" variant="secondary" size="sm" onClick={() => setDialog(null)} disabled={testing}>{t('common.cancel')}</Button>
              <Button type="button" variant="primary" size="sm" onClick={() => void handleTest()} disabled={!ADDRESS_RE.test(testTo.trim())} busy={testing}>
                {t('email.actions.sendTest')}
              </Button>
            </>
          )}
        >
          <div className={styles.testDialog}>
            <div className={styles.field}>
              <label htmlFor={testInputId}>{t('email.test.sendTo')}</label>
              <Input id={testInputId} type="email" value={testTo} onChange={(event) => setTestTo(event.currentTarget.value)} placeholder="you@example.com" />
              <p className={styles.hint}>{t('email.connectors.testGoesThrough', { label: connector.label })}</p>
            </div>
            {testError && <Alert tone="danger">{testError}</Alert>}
          </div>
        </Dialog>
      )}

      {dialog === 'secret' && (
        <Dialog
          open
          onClose={() => setDialog(null)}
          title={connector.secretNeedsReentry
            ? t('email.connectors.enterSecretTitle', { secret: secretName })
            : t('email.connectors.replaceSecretTitle', { secret: secretName })}
          size="sm"
          footer={(
            <>
              <Button type="button" variant="secondary" size="sm" onClick={() => setDialog(null)} disabled={savingSecret}>{t('common.cancel')}</Button>
              <Button type="button" variant="primary" size="sm" onClick={() => void handleSaveSecret()} disabled={secret === ''} busy={savingSecret}>
                {t('email.connectors.saveSecret', { secret: secretName })}
              </Button>
            </>
          )}
        >
          <div className={styles.field}>
            <label htmlFor={secretInputId}>{secretLabel}</label>
            <Input
              id={secretInputId}
              type="password"
              value={secret}
              onChange={(event) => setSecret(event.currentTarget.value)}
              autoComplete="new-password"
              data-1p-ignore="true"
              data-lpignore="true"
              data-form-type="other"
            />
            <p className={styles.hint}>{t('email.connectors.secretDialogHint')}</p>
          </div>
        </Dialog>
      )}
    </article>
  )
}

function DetailRow({ label, value, code = false }: { label: string; value: string; code?: boolean }) {
  return (
    <div className={ws.connectionDetailRow}>
      <dt>{label}</dt>
      <dd>{code ? <code>{value}</code> : value}</dd>
    </div>
  )
}
