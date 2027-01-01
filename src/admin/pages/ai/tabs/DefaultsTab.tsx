/** Per-surface model defaults in the shared AI master-detail workspace. */
import { Alert } from '@ui/components/Alert'
import { useState } from 'react'
import { useAsyncResource } from '@admin/lib/useAsyncResource'
import { t as translateNow, useT, type TranslationKey } from '@admin/i18n'
import { Button } from '@ui/components/Button'
import { pushToast } from '@ui/components/Toast'
import { ModelPicker, type ModelChoice } from '@admin/ai/ModelPicker'
import { CloseIcon } from 'pixel-art-icons/icons/close'
import { CodeIcon } from 'pixel-art-icons/icons/code'
import { DatabaseSolidIcon } from 'pixel-art-icons/icons/database-solid'
import { FileTextSolidIcon } from 'pixel-art-icons/icons/file-text-solid'
import { LayoutSolidIcon } from 'pixel-art-icons/icons/layout-solid'
import { SaveSolidIcon } from 'pixel-art-icons/icons/save-solid'
import { getErrorMessage } from '@core/utils/errorMessage'
import {
  type AiDefaults,
  type CredentialView,
  clearDefault,
  listCredentials,
  listDefaults,
  setDefault,
} from '../../../ai/api'
import { WorkspaceChoice, WorkspaceChoices } from '@admin/shared/SettingsWorkspace/WorkspaceChoices'
import layout from '@admin/shared/SettingsWorkspace/WorkspaceSection.module.css'
import { WorkspaceSection } from '@admin/shared/SettingsWorkspace/WorkspaceSection'
import { ProviderMark } from '../ProviderMark'
import styles from '@admin/shared/SettingsWorkspace/SettingsWorkspace.module.css'

type ToolScope = 'site' | 'content' | 'data' | 'plugin'

type PendingChoices = Partial<Record<ToolScope, ModelChoice>>

const SCOPES: ToolScope[] = ['site', 'content', 'data', 'plugin']
const SCOPE_META: Record<ToolScope, {
  labelKey: TranslationKey
  descriptionKey: TranslationKey
  icon: typeof LayoutSolidIcon
}> = {
  site: {
    labelKey: 'ai.defaults.scopes.site.label',
    descriptionKey: 'ai.defaults.scopes.site.description',
    icon: LayoutSolidIcon,
  },
  content: {
    labelKey: 'ai.defaults.scopes.content.label',
    descriptionKey: 'ai.defaults.scopes.content.description',
    icon: FileTextSolidIcon,
  },
  data: {
    labelKey: 'ai.defaults.scopes.data.label',
    descriptionKey: 'ai.defaults.scopes.data.description',
    icon: DatabaseSolidIcon,
  },
  plugin: {
    labelKey: 'ai.defaults.scopes.plugin.label',
    descriptionKey: 'ai.defaults.scopes.plugin.description',
    icon: CodeIcon,
  },
}

function withoutScopes(choices: PendingChoices, scopes: ToolScope[]): PendingChoices {
  const next = { ...choices }
  for (const scope of scopes) delete next[scope]
  return next
}

export function DefaultsTab({
  onNavigateToProviders,
}: {
  onNavigateToProviders: () => void
}) {
  const t = useT()
  const { data, loading, error, refresh } = useAsyncResource(
    () => Promise.all([listCredentials(), listDefaults()]).then(([creds, defs]) => ({ creds, defs })),
    [],
    { fallbackError: t('ai.defaults.loadError') },
  )
  const credentials: CredentialView[] = data?.creds ?? []
  const defaults: AiDefaults = data?.defs ?? {}
  const [selectedScope, setSelectedScope] = useState<ToolScope>('site')
  // Unsaved choices live above the scope switch, so editing one scope and
  // moving to the next keeps the first choice until "Save defaults" sends them.
  const [pending, setPending] = useState<PendingChoices>({})
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const dirtyScopes = SCOPES.filter((scope) => {
    const choice = pending[scope]
    return choice != null
      && (choice.credentialId !== defaults[scope]?.credentialId || choice.modelId !== defaults[scope]?.modelId)
  })

  async function handleSaveAll() {
    const scopes = dirtyScopes
    setBusy(true)
    setStatus('')
    const results = await Promise.allSettled(scopes.map((scope) => setDefault(scope, pending[scope]!)))
    const savedScopes = scopes.filter((_, index) => results[index]!.status === 'fulfilled')
    // A scope that failed stays pending, so a retry sends only what is left.
    setPending((previous) => withoutScopes(previous, savedScopes))
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') return
      const scopeLabel = translateNow(SCOPE_META[scopes[index]!].labelKey)
      pushToast({
        kind: 'error',
        title: translateNow('ai.defaults.saveScopeFailed', { scope: scopeLabel }),
        body: getErrorMessage(result.reason, translateNow('ai.defaults.errorFallback')),
      })
    })
    if (savedScopes.length > 0) {
      if (savedScopes.length === scopes.length) setStatus(translateNow('ai.defaults.saved'))
      refresh()
    }
    setBusy(false)
  }

  async function handleClear(scope: ToolScope) {
    setBusy(true)
    setStatus('')
    try {
      await clearDefault(scope)
      setPending((previous) => withoutScopes(previous, [scope]))
      setStatus(translateNow('ai.defaults.cleared'))
      refresh()
    } catch (err) {
      const scopeLabel = translateNow(SCOPE_META[scope].labelKey)
      pushToast({
        kind: 'error',
        title: translateNow('ai.defaults.clearScopeFailed', { scope: scopeLabel }),
        body: getErrorMessage(err, translateNow('ai.defaults.errorFallback')),
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <WorkspaceSection title={t('ai.defaults.title')}>
      <WorkspaceChoices title={t('ai.defaults.modelRouting')}>
        {SCOPES.map((scope) => {
          const meta = SCOPE_META[scope]
          const Icon = meta.icon
          const active = selectedScope === scope
          return (
            <WorkspaceChoice
              key={scope}
              icon={<span className={styles.settingsItemIcon} aria-hidden="true">
                <Icon size={16} />
              </span>}
              label={t(meta.labelKey)}
              description={dirtyScopes.includes(scope)
                ? t('ai.defaults.unsavedChoice', { model: pending[scope]?.modelId ?? '' })
                : defaults[scope]?.modelId ?? t('ai.defaults.notConfigured')}
              active={active}
              onSelect={() => {
                setSelectedScope(scope)
                setStatus('')
              }}
            />
          )
        })}
      </WorkspaceChoices>

      <div className={layout.detailCard}>
        {loading && !data ? (
          <div className={styles.emptyState}>{t('ai.defaults.loading')}</div>
        ) : error ? (
          <Alert tone="danger">{error}</Alert>
        ) : (
          <ScopeDetail
            scope={selectedScope}
            credentials={credentials}
            current={defaults[selectedScope]}
            pending={pending[selectedScope]}
            dirtyCount={dirtyScopes.length}
            busy={busy}
            status={status}
            onNavigateToProviders={onNavigateToProviders}
            onChange={(choice) => {
              setPending((previous) => ({ ...previous, [selectedScope]: choice }))
              setStatus('')
            }}
            onSave={() => void handleSaveAll()}
            onClear={() => void handleClear(selectedScope)}
          />
        )}
      </div>
    </WorkspaceSection>
  )
}

function ScopeDetail({
  scope,
  credentials,
  current,
  pending,
  dirtyCount,
  busy,
  status,
  onNavigateToProviders,
  onChange,
  onSave,
  onClear,
}: {
  scope: ToolScope
  credentials: CredentialView[]
  current: { credentialId: string; modelId: string } | undefined
  /** This scope's unsaved choice, if any. */
  pending: ModelChoice | undefined
  /** How many scopes, this one included, have an unsaved choice. */
  dirtyCount: number
  busy: boolean
  status: string
  onNavigateToProviders: () => void
  onChange: (choice: ModelChoice) => void
  onSave: () => void
  onClear: () => void
}) {
  const t = useT()
  const meta = SCOPE_META[scope]
  const Icon = meta.icon
  const scopeLabel = t(meta.labelKey)
  const savedCredential = current
    ? credentials.find((credential) => credential.id === current.credentialId)
    : undefined
  const savedResolves = Boolean(savedCredential)
  const value: ModelChoice | null = pending
    ?? (current && savedResolves
      ? { credentialId: current.credentialId, modelId: current.modelId }
      : null)
  const stale = Boolean(current?.credentialId) && !savedResolves
  const canSave = !busy && dirtyCount > 0
  const canClear = !busy && current != null

  return (
    <article className={styles.settingsDetail} aria-labelledby="default-scope-title">
      <header className={styles.settingsDetailHeader}>
        <span className={styles.settingsHeroIcon} aria-hidden="true">
          <Icon size={22} />
        </span>
        <div className={styles.settingsDetailIdentity}>
          <h2 id="default-scope-title">{scopeLabel}</h2>
          <p>{t(meta.descriptionKey)}</p>
        </div>
      </header>

      <section className={styles.settingsDetailSection}>
        <div className={styles.detailSectionHeader}>
          <div>
            <h3>{t('ai.defaults.defaultModel')}</h3>
            <p>{t('ai.defaults.defaultModelHint')}</p>
          </div>
        </div>

        {credentials.length === 0 ? (
          <div className={styles.defaultsSetupEmpty}>
            <div>
              <h3>{t('ai.defaults.connectFirstTitle')}</h3>
              <p>{t('ai.defaults.connectFirstBody')}</p>
            </div>
            <Button type="button" variant="primary" size="md" onClick={onNavigateToProviders}>
              {t('ai.defaults.goToApi')}
            </Button>
          </div>
        ) : (
          <>
            <div className={styles.settingsFormRow}>
              <label>{t('ai.defaults.credentialAndModel')}</label>
              <div>
                <ModelPicker
                  variant="field"
                  ariaLabel={t('ai.defaults.modelFor', { scope: scopeLabel })}
                  placeholder={t('ai.defaults.chooseModel')}
                  credentials={credentials}
                  credentialsLoaded
                  value={value}
                  onChange={onChange}
                />
                {savedCredential && current && (
                  <span className={styles.defaultCurrentChoice}>
                    <ProviderMark providerId={savedCredential.providerId} size="sm" />
                    {t('ai.defaults.current', { credential: savedCredential.displayLabel, model: current.modelId })}
                  </span>
                )}
                {stale && (
                  <p role="status" className={styles.defaultStaleMessage}>
                    {t('ai.defaults.stale')}
                  </p>
                )}
              </div>
            </div>

            <div className={styles.settingsDetailActions}>
              {current && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={!canClear}
                  onClick={onClear}
                >
                  <CloseIcon size={12} aria-hidden="true" />
                  <span>{t('ai.defaults.clear')}</span>
                </Button>
              )}
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={!canSave}
                onClick={onSave}
              >
                <SaveSolidIcon size={13} aria-hidden="true" />
                <span>{t('ai.defaults.save', { count: dirtyCount > 1 ? dirtyCount : 1 })}</span>
              </Button>
              {status && <span role="status" className={styles.defaultSaveStatus}>{status}</span>}
            </div>
          </>
        )}
      </section>
    </article>
  )
}
