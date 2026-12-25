/** MCP connection management in the shared AI master-detail workspace. */
import { Alert } from '@ui/components/Alert'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { useAsyncResource } from '@admin/lib/useAsyncResource'
import { useCurrentAdminUser } from '@admin/sessionContext'
import { Button } from '@ui/components/Button'
import { Dialog } from '@ui/components/Dialog'
import { Input } from '@ui/components/Input'
import { Select } from '@ui/components/Select'
import { pushToast } from '@ui/components/Toast'
import { t as translateNow, useFormat, useT, type TranslationKey } from '@admin/i18n'
import { cn } from '@ui/cn'
import { CheckIcon } from 'pixel-art-icons/icons/check'
import { CodeIcon } from 'pixel-art-icons/icons/code'
import { CopySolidIcon } from 'pixel-art-icons/icons/copy-solid'
import { GlobeSolidIcon } from 'pixel-art-icons/icons/globe-solid'
import { PlusIcon } from 'pixel-art-icons/icons/plus'
import { TrashSolidIcon } from 'pixel-art-icons/icons/trash-solid'
import { getErrorMessage } from '@core/utils/errorMessage'
import type { CoreCapability } from '@core/capabilities'
import type {
  CreateMcpAccessTokenResult,
  McpConnectionOverview,
  McpConnectionView,
} from '@core/ai'
import { CapabilityPicker } from '@admin/shared/CapabilityPicker'
import { StepUpCancelledMessage, useStepUp } from '@admin/shared/StepUp'
import {
  createMcpAccessToken,
  getMcpConnectionOverview,
  revokeMcpConnection,
} from '../../../ai/api'
import {
  availableMcpCapabilityGroups,
  defaultMcpReadCapabilities,
} from './mcpCapabilities'
import { WorkspaceChoice, WorkspaceChoices } from '@admin/shared/SettingsWorkspace/WorkspaceChoices'
import layout from '@admin/shared/SettingsWorkspace/WorkspaceSection.module.css'
import { WorkspaceSection } from '@admin/shared/SettingsWorkspace/WorkspaceSection'
import dialogStyles from '../../../shared/dialogs/SiteCreateDialog/SiteCreateDialog.module.css'
import styles from '@admin/shared/SettingsWorkspace/SettingsWorkspace.module.css'
import mcpStyles from './McpTab.module.css'

const TTL_OPTIONS: Array<{ value: string; labelKey: TranslationKey }> = [
  { value: '30', labelKey: 'ai.mcp.ttl.days30' },
  { value: '90', labelKey: 'ai.mcp.ttl.days90' },
  { value: '365', labelKey: 'ai.mcp.ttl.year1' },
  { value: 'never', labelKey: 'ai.mcp.ttl.noExpiry' },
]

const DATE_TIME_OPTIONS: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
}

type McpSetupMode = 'oauth' | 'token'
type McpSelection =
  | { kind: 'setup'; mode: McpSetupMode }
  | { kind: 'connection'; id: string }

export function McpTab() {
  const t = useT()
  const {
    data: overview,
    loading,
    error: loadError,
    refresh,
  } = useAsyncResource(() => getMcpConnectionOverview(), [], {
    fallbackError: t('ai.mcp.loadError'),
  })
  const [selection, setSelection] = useState<McpSelection | null>(null)
  const [showTokenDialog, setShowTokenDialog] = useState(false)
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set())

  const connections = overview?.connections ?? []
  const endpoint = overview?.endpoint ?? ''
  const requestedConnection = selection?.kind === 'connection'
    ? connections.find((connection) => connection.id === selection.id)
    : undefined
  const effectiveSelection: McpSelection = selection?.kind === 'setup'
    ? selection
    : requestedConnection
      ? { kind: 'connection', id: requestedConnection.id }
      : connections[0]
        ? { kind: 'connection', id: connections[0].id }
        : { kind: 'setup', mode: 'oauth' }
  const selectedConnection = effectiveSelection.kind === 'connection'
    ? connections.find((connection) => connection.id === effectiveSelection.id)
    : undefined

  async function handleRevoke(connection: McpConnectionView) {
    setBusyIds((previous) => new Set(previous).add(connection.id))
    try {
      await revokeMcpConnection(connection.id)
      refresh()
    } catch (err) {
      pushToast({
        kind: 'error',
        title: translateNow(connection.authMode === 'oauth' ? 'ai.mcp.disconnectFailed' : 'ai.mcp.revokeFailed'),
        body: getErrorMessage(err, translateNow('ai.mcp.errorFallback')),
      })
    } finally {
      setBusyIds((previous) => {
        const next = new Set(previous)
        next.delete(connection.id)
        return next
      })
    }
  }

  return (
    <WorkspaceSection title={t('ai.mcp.title')}>
      {(loading || connections.length > 0) && (
        <WorkspaceChoices title={t('ai.mcp.authorized')}>
          {loading && connections.length === 0 ? (
            <p className={styles.settingsBrowserEmpty}>{t('ai.mcp.loading')}</p>
          ) : (
            connections.map((connection) => {
              const active = effectiveSelection.kind === 'connection'
                && effectiveSelection.id === connection.id
              return (
                <WorkspaceChoice
                  key={connection.id}
                  icon={<McpMark mode={connection.authMode === 'oauth' ? 'oauth' : 'token'} />}
                  label={connection.label}
                  description={connection.revoked
                        ? t('ai.mcp.revoked')
                        : t('ai.mcp.permissionsCount', { count: connection.capabilities.length })}
                  active={active}
                  onSelect={() => setSelection({ kind: 'connection', id: connection.id })}
                />
              )
            })
          )}
        </WorkspaceChoices>
      )}

      <WorkspaceChoices title={t('ai.mcp.addTitle')}>
        {(['oauth', 'token'] as const).map((mode) => {
          const active = effectiveSelection.kind === 'setup' && effectiveSelection.mode === mode
          const oauth = mode === 'oauth'
          return (
            <WorkspaceChoice
              key={mode}
              icon={<McpMark mode={mode} />}
              label={oauth ? t('ai.mcp.modes.oauthLabel') : t('ai.mcp.modes.tokenLabel')}
              description={oauth ? t('ai.mcp.modes.oauthHint') : t('ai.mcp.modes.tokenHint')}
              active={active}
              onSelect={() => setSelection({ kind: 'setup', mode })}
            />
          )
        })}
      </WorkspaceChoices>

      <div className={layout.detailCard}>
        {loading ? (
          <div className={styles.emptyState}>{t('ai.mcp.loading')}</div>
        ) : loadError ? (
          <Alert tone="danger">{loadError}</Alert>
        ) : selectedConnection ? (
          <ConnectionDetail
            connection={selectedConnection}
            busy={busyIds.has(selectedConnection.id)}
            onRevoke={() => handleRevoke(selectedConnection)}
          />
        ) : effectiveSelection.kind === 'setup' && effectiveSelection.mode === 'token' ? (
          <TokenSetupPanel onCreate={() => setShowTokenDialog(true)} />
        ) : (
          <OAuthSetupPanel overview={overview} />
        )}
      </div>

      {showTokenDialog && endpoint && (
        <CreateAccessTokenDialog
          endpoint={endpoint}
          onClose={() => setShowTokenDialog(false)}
          onCreated={refresh}
        />
      )}
    </WorkspaceSection>
  )
}

function McpMark({ mode, large = false }: { mode: McpSetupMode; large?: boolean }) {
  const Icon = mode === 'oauth' ? GlobeSolidIcon : CodeIcon
  return (
    <span
      className={cn(
        large ? styles.settingsHeroIcon : styles.settingsItemIcon,
        mode === 'oauth' ? mcpStyles.oauthIcon : mcpStyles.tokenIcon,
      )}
      aria-hidden="true"
    >
      <Icon size={large ? 22 : 16} />
    </span>
  )
}

function OAuthSetupPanel({
  overview,
}: {
  overview: McpConnectionOverview | null | undefined
}) {
  const t = useT()
  const endpoint = overview?.endpoint ?? ''
  return (
    <article className={styles.settingsDetail} aria-labelledby="mcp-oauth-title">
      <header className={styles.settingsDetailHeader}>
        <McpMark mode="oauth" large />
        <div className={styles.settingsDetailIdentity}>
          <span className={styles.detailEyebrow}>{t('ai.mcp.oauth.eyebrow')}</span>
          <h2 id="mcp-oauth-title">{t('ai.mcp.oauth.title')}</h2>
          <p>{t('ai.mcp.oauth.subtitle')}</p>
        </div>
      </header>

      <section className={styles.settingsDetailSection}>
        <div className={styles.detailSectionHeader}>
          <div>
            <h3>{t('ai.mcp.oauth.urlTitle')}</h3>
            <p>{t('ai.mcp.oauth.urlHint')}</p>
          </div>
        </div>
        <CopyField
          label={t('ai.mcp.oauth.endpointLabel')}
          value={endpoint || t('common.loading')}
          copyLabel={t('ai.mcp.copyUrl')}
          disabled={!endpoint}
        />
        {overview && (
          overview.remoteAccess === 'local-only' ? (
            <Alert tone="warning" role="status" title={t('ai.mcp.oauth.localOnlyTitle')}>
              {t('ai.mcp.oauth.localOnlyBody')}
            </Alert>
          ) : (
            <Alert tone="success" role="status" title={t('ai.mcp.oauth.publicTitle')}>
              {t('ai.mcp.oauth.publicBody')}
            </Alert>
          )
        )}
      </section>

      <section className={styles.settingsDetailSection}>
        <div className={styles.detailSectionHeader}>
          <div>
            <h3>{t('ai.mcp.oauth.clientTitle')}</h3>
            <p>{t('ai.mcp.oauth.clientHint')}</p>
          </div>
        </div>
        <ol className={mcpStyles.steps}>
          <li>{t('ai.mcp.oauth.step1')}</li>
          <li>{t('ai.mcp.oauth.step2')}</li>
          <li>{t('ai.mcp.oauth.step3')}</li>
        </ol>
        <OpenWorkspaceNote />
      </section>
    </article>
  )
}

/**
 * Shown on both setup panels: an agent cannot edit a site on its own. Editing
 * tools are relayed to the connection owner's open workspace, so a client set
 * up for unattended editing would only find out from a failed tool call.
 */
function OpenWorkspaceNote() {
  const t = useT()
  return (
    <Alert tone="info" title={t('ai.mcp.workspaceNote.title')}>
      {t('ai.mcp.workspaceNote.body')}
    </Alert>
  )
}

function TokenSetupPanel({ onCreate }: { onCreate: () => void }) {
  const t = useT()
  return (
    <article className={styles.settingsDetail} aria-labelledby="mcp-token-title">
      <header className={styles.settingsDetailHeader}>
        <McpMark mode="token" large />
        <div className={styles.settingsDetailIdentity}>
          <h2 id="mcp-token-title">{t('ai.mcp.token.title')}</h2>
          <p>{t('ai.mcp.token.subtitle')}</p>
        </div>
      </header>

      <section className={styles.settingsDetailSection}>
        <div className={styles.detailSectionHeader}>
          <div>
            <h3>{t('ai.mcp.token.scopedTitle')}</h3>
            <p>{t('ai.mcp.token.scopedHint')}</p>
          </div>
        </div>
        <ul className={mcpStyles.featureList}>
          <li>{t('ai.mcp.token.feature1')}</li>
          <li>{t('ai.mcp.token.feature2')}</li>
          <li>{t('ai.mcp.token.feature3')}</li>
        </ul>
        <OpenWorkspaceNote />
        <div className={styles.settingsDetailActions}>
          <Button type="button" variant="primary" size="md" onClick={onCreate}>
            <PlusIcon size={14} aria-hidden="true" />
            <span>{t('ai.mcp.token.create')}</span>
          </Button>
        </div>
      </section>
    </article>
  )
}

function ConnectionDetail({
  connection,
  busy,
  onRevoke,
}: {
  connection: McpConnectionView
  busy: boolean
  onRevoke: () => Promise<void>
}) {
  const t = useT()
  const format = useFormat()
  const mode: McpSetupMode = connection.authMode === 'oauth' ? 'oauth' : 'token'
  return (
    <article className={styles.settingsDetail} aria-labelledby="mcp-connection-title">
      <header className={styles.settingsDetailHeader}>
        <McpMark mode={mode} large />
        <div className={styles.settingsDetailIdentity}>
          <span className={styles.detailEyebrow}>{t('ai.mcp.connection.eyebrow')}</span>
          <h2 id="mcp-connection-title">{connection.label}</h2>
          <p>{connection.authMode === 'oauth' ? t('ai.mcp.connection.oauthKind') : t('ai.mcp.connection.tokenKind')}</p>
        </div>
        <span className={connection.revoked ? styles.connectionStatusWarning : styles.connectionStatus}>
          {connection.revoked ? t('ai.mcp.revoked') : t('ai.mcp.active')}
        </span>
      </header>

      <section className={styles.settingsDetailSection}>
        <div className={styles.detailSectionHeader}>
          <div>
            <h3>{t('ai.mcp.connection.title')}</h3>
            <p>{t('ai.mcp.connection.hint')}</p>
          </div>
        </div>
        <dl className={styles.connectionDetails}>
          <ConnectionDetailRow label={t('ai.mcp.connection.authentication')} value={connection.authMode === 'oauth' ? 'OAuth 2.1' : 'Bearer token'} />
          <ConnectionDetailRow label={t('ai.mcp.connection.created')} value={format.date(connection.createdAt, DATE_TIME_OPTIONS)} />
          <ConnectionDetailRow label={t('ai.mcp.connection.lastUsed')} value={connection.lastUsedAt ? format.date(connection.lastUsedAt, DATE_TIME_OPTIONS) : t('ai.mcp.connection.never')} />
          <ConnectionDetailRow label={t('ai.mcp.connection.expires')} value={connection.expiresAt ? format.date(connection.expiresAt, DATE_TIME_OPTIONS) : t('ai.mcp.ttl.noExpiry')} />
        </dl>
      </section>

      <section className={styles.settingsDetailSection}>
        <div className={styles.detailSectionHeader}>
          <div>
            <h3>{t('ai.mcp.connection.permissionsTitle')}</h3>
            <p>{t('ai.mcp.connection.permissionsHint', { count: connection.capabilities.length })}</p>
          </div>
        </div>
        <div className={mcpStyles.capabilityList}>
          {connection.capabilities.map((capability) => (
            <code key={capability} className={mcpStyles.capabilityChip}>{capability}</code>
          ))}
        </div>
      </section>

      <div className={styles.credentialDangerZone}>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          tone="danger"
          onClick={() => void onRevoke()}
          disabled={busy || connection.revoked}
        >
          <TrashSolidIcon size={14} aria-hidden="true" />
          <span>
            {connection.revoked
              ? t('ai.mcp.revoked')
              : connection.authMode === 'oauth' ? t('ai.mcp.connection.disconnect') : t('ai.mcp.connection.revoke')}
          </span>
        </Button>
        <p>{t('ai.mcp.connection.revokeHint')}</p>
      </div>
    </article>
  )
}

function ConnectionDetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.connectionDetailRow}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

const ACCESS_TOKEN_FORM_ID = 'mcp-access-token-form'

function CreateAccessTokenDialog({
  endpoint,
  onClose,
  onCreated,
}: {
  endpoint: string
  onClose: () => void
  onCreated: () => void
}) {
  const t = useT()
  const labelInputId = useId()
  const ttlInputId = useId()
  const currentUser = useCurrentAdminUser()
  const { runStepUp } = useStepUp()
  const groups = availableMcpCapabilityGroups(currentUser, t)

  const [label, setLabel] = useState('')
  const [ttlDays, setTtlDays] = useState('90')
  const [selected, setSelected] = useState<Set<CoreCapability>>(
    () => defaultMcpReadCapabilities(groups),
  )
  const [busy, setBusy] = useState(false)
  const [created, setCreated] = useState<CreateMcpAccessTokenResult | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    try {
      const capabilities = [...selected]
      const result = await runStepUp(() => createMcpAccessToken({
        label,
        capabilities,
        ttlDays: ttlDays === 'never' ? null : parseInt(ttlDays, 10),
      }))
      setCreated(result)
      onCreated()
    } catch (err) {
      if (err instanceof Error && err.message === StepUpCancelledMessage) return
      pushToast({
        kind: 'error',
        title: translateNow('ai.mcp.dialog.createFailed'),
        body: getErrorMessage(err, translateNow('ai.mcp.dialog.createErrorFallback')),
      })
    } finally {
      setBusy(false)
    }
  }

  if (created) {
    return <AccessTokenResultDialog endpoint={endpoint} result={created} onClose={onClose} />
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('ai.mcp.dialog.createTitle')}
      size="xl"
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={onClose} disabled={busy}>
            <span>{t('common.cancel')}</span>
          </Button>
          <Button
            type="submit"
            form={ACCESS_TOKEN_FORM_ID}
            variant="primary"
            size="sm"
            disabled={busy || selected.size === 0 || !label.trim()}
          >
            <PlusIcon size={14} aria-hidden="true" />
            <span>{busy ? t('ai.common.creating') : t('ai.mcp.dialog.create')}</span>
          </Button>
        </>
      }
    >
      <form id={ACCESS_TOKEN_FORM_ID} className={dialogStyles.form} onSubmit={(event) => void handleSubmit(event)}>
        <p className={mcpStyles.dialogIntro}>
          {t('ai.mcp.dialog.intro')}
        </p>
        <div className={dialogStyles.field}>
          <label htmlFor={labelInputId} className={dialogStyles.label}>{t('ai.mcp.dialog.tokenName')}</label>
          <Input
            id={labelInputId}
            value={label}
            onChange={(event) => setLabel(event.currentTarget.value)}
            placeholder={t('ai.mcp.dialog.tokenNamePlaceholder')}
            required
          />
        </div>
        <div className={dialogStyles.field}>
          <label htmlFor={ttlInputId} className={dialogStyles.label}>{t('ai.mcp.dialog.expiresAfter')}</label>
          <Select
            id={ttlInputId}
            value={ttlDays}
            onChange={(event) => setTtlDays(event.currentTarget.value)}
            options={TTL_OPTIONS.map(({ value, labelKey }) => ({ value, label: t(labelKey) }))}
          />
        </div>
        <CapabilityPicker groups={groups} selected={selected} onChange={setSelected} />
      </form>
    </Dialog>
  )
}

function AccessTokenResultDialog({
  endpoint,
  result,
  onClose,
}: {
  endpoint: string
  result: CreateMcpAccessTokenResult
  onClose: () => void
}) {
  const t = useT()
  const accessToken = result.accessToken
  const claudeCommand = `claude mcp add instatic --transport http ${endpoint} --header "Authorization: Bearer ${accessToken}"`
  const bridgeArgs = [
    '-y',
    'mcp-remote@latest',
    endpoint,
    ...(endpoint.startsWith('http://') ? ['--allow-http'] : []),
    '--transport',
    'http-only',
    '--header',
    'Authorization:${INSTATIC_MCP_AUTH}',
  ]
  const desktopConfig = JSON.stringify({
    mcpServers: {
      instatic: {
        command: 'npx',
        args: bridgeArgs,
        env: { INSTATIC_MCP_AUTH: `Bearer ${accessToken}` },
      },
    },
  }, null, 2)

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('ai.mcp.result.title')}
      size="xl"
      footer={
        <Button type="button" variant="primary" size="sm" onClick={onClose}>
          <span>{t('common.done')}</span>
        </Button>
      }
    >
      <div className={mcpStyles.tokenBody}>
        <Alert tone="warning" role="status">
          {t('ai.mcp.result.copyWarning')}
        </Alert>
        <CopyField label={t('ai.mcp.result.tokenLabel')} value={accessToken} copyLabel={t('ai.mcp.result.copyToken')} />
        <div className={mcpStyles.setupResult}>
          <h3>{t('ai.mcp.result.cliTitle')}</h3>
          <p>{t('ai.mcp.result.cliHint')}</p>
          <CopyField label={t('ai.mcp.result.commandLabel')} value={claudeCommand} copyLabel={t('ai.mcp.result.copyCommand')} />
        </div>
        <div className={mcpStyles.setupResult}>
          <h3>{t('ai.mcp.result.desktopTitle')}</h3>
          <p>
            {t('ai.mcp.result.desktopBefore')}<code>claude_desktop_config.json</code>{t('ai.mcp.result.desktopAfter')}
          </p>
          <CopyField label={t('ai.mcp.result.desktopConfigLabel')} value={desktopConfig} copyLabel={t('ai.mcp.result.copyJson')} />
        </div>
      </div>
    </Dialog>
  )
}

function CopyField({
  label,
  value,
  copyLabel,
  disabled = false,
}: {
  label: string
  value: string
  copyLabel: string
  disabled?: boolean
}) {
  const t = useT()
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
    } catch (err) {
      console.error('[McpTab] clipboard write failed:', err)
      pushToast({
        kind: 'error',
        title: translateNow('ai.mcp.copyFailed'),
        body: getErrorMessage(err, translateNow('ai.mcp.clipboardErrorFallback')),
      })
    }
  }

  return (
    <div className={mcpStyles.copyField}>
      <span className={mcpStyles.copyLabel}>{label}</span>
      <div className={mcpStyles.copyRow}>
        <code className={mcpStyles.codeBlock}>{value}</code>
        <Button
          type="button"
          variant="secondary"
          size="md"
          active={copied}
          className={mcpStyles.copyButton}
          onClick={() => void copy()}
          disabled={disabled}
        >
          {copied
            ? <CheckIcon size={13} aria-hidden="true" />
            : <CopySolidIcon size={13} aria-hidden="true" />}
          <span>{copied ? t('ai.mcp.copied') : copyLabel}</span>
        </Button>
      </div>
    </div>
  )
}
