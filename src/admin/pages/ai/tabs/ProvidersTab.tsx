/** Provider management in the shared AI master-detail workspace. */
import { Alert } from '@ui/components/Alert'
import { useId, useState } from 'react'
import { useAsyncResource } from '@admin/lib/useAsyncResource'
import { t as translateNow, useFormat, useT, type TFunction } from '@admin/i18n'
import { Button } from '@ui/components/Button'
import { Dialog } from '@ui/components/Dialog'
import { Input } from '@ui/components/Input'
import { pushToast } from '@ui/components/Toast'
import { ArrowRightIcon } from 'pixel-art-icons/icons/arrow-right'
import { CheckIcon } from 'pixel-art-icons/icons/check'
import { PlusIcon } from 'pixel-art-icons/icons/plus'
import { TrashSolidIcon } from 'pixel-art-icons/icons/trash-solid'
import { getErrorMessage } from '@core/utils/errorMessage'
import {
  type AiModel,
  type CreateCredentialBody,
  type CredentialView,
  type TestResult,
  createCredential,
  deleteCredential,
  listCredentials,
  listModels,
  testCredential,
} from '../../../ai/api'
import { ProviderMark } from '../ProviderMark'
import { WorkspaceChoice, WorkspaceChoices } from '@admin/shared/SettingsWorkspace/WorkspaceChoices'
import layout from '@admin/shared/SettingsWorkspace/WorkspaceSection.module.css'
import { WorkspaceSection } from '@admin/shared/SettingsWorkspace/WorkspaceSection'
import {
  PROVIDER_SPECS,
  getProviderSpec,
  type ProviderId,
  type ProviderSpec,
} from '../providerCatalog'
import styles from '@admin/shared/SettingsWorkspace/SettingsWorkspace.module.css'

type Selection =
  | { kind: 'credential'; id: string }
  | { kind: 'provider'; providerId: ProviderId }

type Format = ReturnType<typeof useFormat>

const DATE_TIME_OPTIONS: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
}

const API_KEY_PLACEHOLDER: Partial<Record<ProviderId, string>> = {
  anthropic: 'sk-ant-...',
  openai: 'sk-...',
  openrouter: 'sk-or-...',
}

export function ProvidersTab({
  onNavigateToDefaults,
}: {
  onNavigateToDefaults: () => void
}) {
  const t = useT()
  const {
    data: loadedCredentials,
    loading,
    error,
    refresh,
  } = useAsyncResource(() => listCredentials(), [], {
    fallbackError: t('ai.providers.loadError'),
  })
  const [createdCredential, setCreatedCredential] = useState<CredentialView | null>(null)
  const [selection, setSelection] = useState<Selection | null>(null)
  const [testResults, setTestResults] = useState<Record<string, TestResult>>({})
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set())
  const [removeCandidate, setRemoveCandidate] = useState<CredentialView | null>(null)

  const loaded = loadedCredentials ?? []
  const credentials = createdCredential && !loaded.some((item) => item.id === createdCredential.id)
    ? [createdCredential, ...loaded]
    : loaded

  const effectiveSelection: Selection = selection
    ?? (credentials[0]
      ? { kind: 'credential', id: credentials[0].id }
      : { kind: 'provider', providerId: 'anthropic' })
  const selectedCredential = effectiveSelection.kind === 'credential'
    ? credentials.find((credential) => credential.id === effectiveSelection.id)
    : undefined

  async function handleTest(credential: CredentialView) {
    setBusyIds((previous) => new Set(previous).add(credential.id))
    try {
      const result = await testCredential(credential.id)
      setTestResults((previous) => ({ ...previous, [credential.id]: result }))
      if (!result.ok) {
        pushToast({
          kind: 'error',
          title: translateNow('ai.providers.testFailedTitle'),
          body: result.error ?? translateNow('ai.providers.testRejected'),
        })
      }
    } catch (err) {
      pushToast({
        kind: 'error',
        title: translateNow('ai.providers.testFailedTitle'),
        body: getErrorMessage(err, translateNow('ai.providers.connectionErrorFallback')),
      })
    } finally {
      setBusyIds((previous) => {
        const next = new Set(previous)
        next.delete(credential.id)
        return next
      })
    }
  }

  async function handleDelete(credential: CredentialView) {
    setBusyIds((previous) => new Set(previous).add(credential.id))
    try {
      await deleteCredential(credential.id)
      const nextCredential = credentials.find((item) => item.id !== credential.id)
      setSelection(nextCredential
        ? { kind: 'credential', id: nextCredential.id }
        : { kind: 'provider', providerId: credential.providerId })
      if (createdCredential?.id === credential.id) setCreatedCredential(null)
      setRemoveCandidate(null)
      refresh()
      pushToast({ kind: 'success', title: translateNow('ai.providers.removed') })
    } catch (err) {
      pushToast({
        kind: 'error',
        title: translateNow('ai.providers.removeFailed'),
        body: getErrorMessage(err, translateNow('ai.providers.removeErrorFallback')),
      })
    } finally {
      setBusyIds((previous) => {
        const next = new Set(previous)
        next.delete(credential.id)
        return next
      })
    }
  }

  function handleCreated(credential: CredentialView) {
    setCreatedCredential(credential)
    setSelection({ kind: 'credential', id: credential.id })
    refresh()
  }

  return (
    <WorkspaceSection title={t('ai.providers.title')}>
      {error && <Alert tone="danger">{error}</Alert>}
      {(loading || credentials.length > 0) && (
        <WorkspaceChoices title={t('ai.providers.credentials')}>
          {loading && credentials.length === 0 ? (
            <p className={styles.settingsBrowserEmpty}>{t('ai.providers.loading')}</p>
          ) : (
            credentials.map((credential) => {
              const provider = getProviderSpec(credential.providerId)
              const testResult = testResults[credential.id]
              const healthy = credential.keyFingerprintCurrent && testResult?.ok !== false
              const active = effectiveSelection.kind === 'credential'
                && effectiveSelection.id === credential.id
              return (
                <WorkspaceChoice
                  key={credential.id}
                  icon={<ProviderMark providerId={credential.providerId} size="sm" />}
                  label={credential.displayLabel}
                  description={<>
                    <span className={healthy ? styles.healthDot : styles.warningDot} />
                    {healthy ? t(provider.labelKey) : t('ai.providers.needsAttention')}
                  </>}
                  active={active}
                  onSelect={() => setSelection({ kind: 'credential', id: credential.id })}
                />
              )
            })
          )}
        </WorkspaceChoices>
      )}

      <WorkspaceChoices title={t('ai.providers.addTitle')}>
        {PROVIDER_SPECS.map((provider) => {
          const active = effectiveSelection.kind === 'provider'
            && effectiveSelection.providerId === provider.id
          return (
            <WorkspaceChoice
              key={provider.id}
              icon={<ProviderMark providerId={provider.id} size="sm" />}
              label={t(provider.labelKey)}
              description={t(provider.shortLabelKey)}
              active={active}
              onSelect={() => setSelection({ kind: 'provider', providerId: provider.id })}
            />
          )
        })}
      </WorkspaceChoices>

      <div className={layout.detailCard}>
        {selectedCredential ? (
          <CredentialDetail
            key={selectedCredential.id}
            credential={selectedCredential}
            busy={busyIds.has(selectedCredential.id)}
            testResult={testResults[selectedCredential.id]}
            onTest={() => handleTest(selectedCredential)}
            onRemove={() => setRemoveCandidate(selectedCredential)}
            onNavigateToDefaults={onNavigateToDefaults}
          />
        ) : effectiveSelection.kind === 'provider' ? (
          <ProviderSetupPanel
            key={effectiveSelection.providerId}
            provider={getProviderSpec(effectiveSelection.providerId)}
            onCreated={handleCreated}
          />
        ) : null}
      </div>

      {removeCandidate && (
        <Dialog
          open
          onClose={() => setRemoveCandidate(null)}
          title={t('ai.providers.removeTitle')}
          size="sm"
          footer={(
            <>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setRemoveCandidate(null)}
                disabled={busyIds.has(removeCandidate.id)}
              >
                {t('common.cancel')}
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => void handleDelete(removeCandidate)}
                disabled={busyIds.has(removeCandidate.id)}
              >
                <TrashSolidIcon size={13} aria-hidden="true" />
                <span>{t('ai.providers.removeButton')}</span>
              </Button>
            </>
          )}
        >
          <p className={styles.removeDialogCopy}>
            {t('ai.providers.removeBodyBefore')}<strong>{removeCandidate.displayLabel}</strong>{t('ai.providers.removeBodyAfter')}
          </p>
        </Dialog>
      )}
    </WorkspaceSection>
  )
}

function CredentialDetail({
  credential,
  busy,
  testResult,
  onTest,
  onRemove,
  onNavigateToDefaults,
}: {
  credential: CredentialView
  busy: boolean
  testResult: TestResult | undefined
  onTest: () => Promise<void>
  onRemove: () => void
  onNavigateToDefaults: () => void
}) {
  const t = useT()
  const format = useFormat()
  const provider = getProviderSpec(credential.providerId)
  const {
    data: models,
    loading: modelsLoading,
    error: modelsError,
  } = useAsyncResource(
    () => listModels(credential.providerId, credential.id),
    [credential.id, credential.providerId],
    { fallbackError: t('ai.providers.modelsLoadError') },
  )
  const status = !credential.keyFingerprintCurrent
    ? t('ai.providers.status.reenterKey')
    : testResult?.ok === true
      ? t('ai.providers.status.connected')
      : t('ai.providers.status.configured')

  return (
    <article className={styles.credentialDetail} aria-labelledby="credential-detail-title">
      <header className={styles.credentialDetailHeader}>
        <div className={styles.credentialDetailIdentity}>
          <ProviderMark providerId={credential.providerId} size="lg" />
          <div>
            <div className={styles.credentialTitleRow}>
              <h2 id="credential-detail-title">{credential.displayLabel}</h2>
              <span
                className={credential.keyFingerprintCurrent
                  ? styles.connectionStatus
                  : styles.connectionStatusWarning}
              >
                <span className={credential.keyFingerprintCurrent ? styles.healthDot : styles.warningDot} />
                {status}
              </span>
            </div>
            <p>{t(provider.labelKey)}</p>
          </div>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="md"
          onClick={() => void onTest()}
          disabled={busy}
        >
          <CheckIcon size={14} aria-hidden="true" />
          <span>{t('ai.providers.testConnection')}</span>
        </Button>
      </header>

      {testResult && (
        <Alert tone={testResult.ok ? 'success' : 'danger'} role="status">
          {testResult.ok
            ? t('ai.providers.testHealthy', { count: format.number(testResult.modelCount ?? 0) })
            : testResult.error ?? t('ai.providers.testFailedBody')}
        </Alert>
      )}

      <DetailSection title={t('ai.providers.connection')}>
        <dl className={styles.connectionDetails}>
          <DetailRow label={t('ai.providers.authentication')} value={credential.authMode === 'apiKey' ? t('ai.providers.apiKey') : t('ai.providers.endpointUrl')} />
          <DetailRow label={t('ai.providers.credential')} value={t('ai.providers.encryptedCredential')} />
          <DetailRow label={t('ai.providers.endpoint')} value={credential.baseUrl ?? t(provider.endpointLabelKey)} code={Boolean(credential.baseUrl)} />
          <DetailRow
            label={t('ai.providers.lastUsed')}
            value={credential.lastUsedAt ? format.date(credential.lastUsedAt, DATE_TIME_OPTIONS) : t('ai.providers.notUsedYet')}
          />
        </dl>
      </DetailSection>

      <DetailSection
        title={t('ai.providers.availableModels')}
        description={t('ai.providers.availableModelsHint')}
        action={(
          <Button type="button" variant="ghost" size="sm" onClick={onNavigateToDefaults}>
            <span>{t('ai.providers.setDefaults')}</span>
            <ArrowRightIcon size={12} aria-hidden="true" />
          </Button>
        )}
      >
        <ModelsTable models={models ?? []} loading={modelsLoading} error={modelsError} />
      </DetailSection>

      <div className={styles.credentialDangerZone}>
        <Button type="button" variant="ghost" tone="danger" size="sm" onClick={onRemove}>
          <TrashSolidIcon size={14} aria-hidden="true" />
          <span>{t('ai.providers.removeButton')}</span>
        </Button>
        <p>{t('ai.providers.dangerHint')}</p>
      </div>
    </article>
  )
}

function DetailSection({
  title,
  description,
  action,
  children,
}: {
  title: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className={styles.detailSection}>
      <div className={styles.detailSectionHeader}>
        <div>
          <h3>{title}</h3>
          {description && <p>{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

function DetailRow({
  label,
  value,
  code = false,
}: {
  label: string
  value: string
  code?: boolean
}) {
  return (
    <div className={styles.connectionDetailRow}>
      <dt>{label}</dt>
      <dd>{code ? <code>{value}</code> : value}</dd>
    </div>
  )
}

function ModelsTable({
  models,
  loading,
  error,
}: {
  models: AiModel[]
  loading: boolean
  error: string | null
}) {
  const t = useT()
  const format = useFormat()
  if (loading) return <p className={styles.detailEmpty}>{t('ai.providers.modelsLoading')}</p>
  if (error) return <Alert tone="danger">{error}</Alert>
  if (models.length === 0) return <p className={styles.detailEmpty}>{t('ai.providers.modelsEmpty')}</p>

  return (
    <div className={styles.modelsTable} role="table" aria-label={t('ai.providers.availableModels')}>
      <div className={styles.modelsTableHeader} role="row">
        <span role="columnheader">{t('ai.providers.colModel')}</span>
        <span role="columnheader">{t('ai.providers.colContextWindow')}</span>
        <span role="columnheader">{t('ai.providers.colStatus')}</span>
      </div>
      {models.slice(0, 8).map((model) => (
        <div key={model.id} className={styles.modelsTableRow} role="row">
          <span role="cell" className={styles.modelIdentity}>
            <strong>{model.label}</strong>
            <code>{model.id}</code>
          </span>
          <span role="cell">{formatContextWindow(model.contextWindow, t, format)}</span>
          <span role="cell" className={styles.modelAvailability}>
            <span className={styles.healthDot} />
            {t('ai.providers.modelAvailable')}
          </span>
        </div>
      ))}
    </div>
  )
}

function formatContextWindow(contextWindow: number | undefined, t: TFunction, format: Format): string {
  if (!contextWindow) return t('ai.providers.notReported')
  if (contextWindow >= 1_000_000) {
    return t('ai.providers.tokensMillions', { value: format.number(contextWindow / 1_000_000, { maximumFractionDigits: 1 }) })
  }
  if (contextWindow >= 1_000) {
    return t('ai.providers.tokensThousands', { value: format.number(Math.round(contextWindow / 1_000)) })
  }
  return t('ai.providers.tokens', { count: format.number(contextWindow) })
}

function ProviderSetupPanel({
  provider,
  onCreated,
}: {
  provider: ProviderSpec
  onCreated: (credential: CredentialView) => void
}) {
  const t = useT()
  return (
    <article className={styles.providerSetup} aria-labelledby="provider-setup-title">
      <header className={styles.providerSetupHeader}>
        <ProviderMark providerId={provider.id} size="lg" />
        <div>
          <h2 id="provider-setup-title">{t('ai.providers.connectTitle', { provider: t(provider.labelKey) })}</h2>
          <p>{t(provider.descriptionKey)}</p>
        </div>
      </header>

      <section className={styles.providerSetupFormSection}>
        <div className={styles.detailSectionHeader}>
          <div>
            <h3>{t('ai.providers.connectionDetails')}</h3>
            <p>{t('ai.providers.connectionDetailsHint')}</p>
          </div>
        </div>
        <AddCredentialForm provider={provider} onCreated={onCreated} />
      </section>

    </article>
  )
}

function AddCredentialForm({
  provider,
  onCreated,
}: {
  provider: ProviderSpec
  onCreated: (credential: CredentialView) => void
}) {
  const t = useT()
  const formId = useId()
  const labelInputId = useId()
  const apiKeyInputId = useId()
  const baseUrlInputId = useId()
  const [displayLabel, setDisplayLabel] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [baseUrl, setBaseUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const baseUrlPlaceholder = provider.id === 'ollama'
    ? 'http://localhost:11434'
    : 'https://api.example.com/v1'

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    try {
      const body: CreateCredentialBody = provider.authMode === 'apiKey'
        ? {
            providerId: provider.id,
            authMode: 'apiKey',
            displayLabel,
            apiKey,
          }
        : {
            providerId: provider.id,
            authMode: 'baseUrl',
            displayLabel,
            baseUrl,
            ...(apiKey ? { apiKey } : {}),
          }
      const credential = await createCredential(body)
      onCreated(credential)
      pushToast({ kind: 'success', title: translateNow('ai.providers.connected', { provider: translateNow(provider.labelKey) }) })
    } catch (err) {
      pushToast({
        kind: 'error',
        title: translateNow('ai.providers.connectFailed', { provider: translateNow(provider.labelKey) }),
        body: getErrorMessage(err, translateNow('ai.providers.connectionErrorFallback')),
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form id={formId} className={styles.providerSetupForm} onSubmit={(event) => void handleSubmit(event)}>
      <div className={styles.providerSetupField}>
        <label htmlFor={labelInputId}>{t('ai.providers.displayLabel')}</label>
        <div>
          <Input
            id={labelInputId}
            value={displayLabel}
            onChange={(event) => setDisplayLabel(event.currentTarget.value)}
            placeholder={t('ai.providers.displayLabelPlaceholder', { provider: t(provider.labelKey) })}
            required
          />
          <p>{t('ai.providers.displayLabelHint')}</p>
        </div>
      </div>

      {provider.authMode === 'baseUrl' && (
        <div className={styles.providerSetupField}>
          <label htmlFor={baseUrlInputId}>{t('ai.providers.baseUrl')}</label>
          <div>
            <Input
              id={baseUrlInputId}
              value={baseUrl}
              onChange={(event) => setBaseUrl(event.currentTarget.value)}
              placeholder={baseUrlPlaceholder}
              required
            />
            <p>{t('ai.providers.baseUrlHint')}</p>
          </div>
        </div>
      )}

      <div className={styles.providerSetupField}>
        <label htmlFor={apiKeyInputId}>
          {provider.authMode === 'apiKey'
            ? t('ai.providers.apiKey')
            : provider.id === 'ollama' ? t('ai.providers.bearerToken') : t('ai.providers.apiKey')}
          {provider.authMode === 'baseUrl' && <span>{t('ai.providers.optional')}</span>}
        </label>
        <div>
          <Input
            id={apiKeyInputId}
            type="password"
            value={apiKey}
            onChange={(event) => setApiKey(event.currentTarget.value)}
            placeholder={
              API_KEY_PLACEHOLDER[provider.id]
              ?? (provider.id === 'openai-compatible'
                ? t('ai.providers.apiKeyPlaceholderOptional')
                : t('ai.providers.apiKeyPlaceholderBlank'))
            }
            autoComplete="new-password"
            data-1p-ignore="true"
            data-lpignore="true"
            data-bwignore="true"
            data-form-type="other"
            required={provider.authMode === 'apiKey'}
          />
          <p>{provider.authMode === 'apiKey' ? t('ai.providers.apiKeyHint') : t('ai.providers.apiKeyOptionalHint')}</p>
        </div>
      </div>

      <div className={styles.providerSetupActions}>
        <Button type="submit" variant="primary" size="md" disabled={busy}>
          <PlusIcon size={14} aria-hidden="true" />
          <span>{busy ? t('ai.providers.connecting') : t('ai.providers.connectTitle', { provider: t(provider.labelKey) })}</span>
        </Button>
      </div>
    </form>
  )
}
