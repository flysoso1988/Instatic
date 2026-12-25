import { useEffect, useRef, useState } from 'react'
import { CodeIcon } from 'pixel-art-icons/icons/code'
import { CopySolidIcon } from 'pixel-art-icons/icons/copy-solid'
import { apiRequest } from '@core/http'
import { ServiceOverviewSchema, ServiceCodeSchema, ServiceRenewalReceiptSchema, type ServiceAccount } from '@core/serviceAccounts'
import { getErrorMessage } from '@core/utils/errorMessage'
import { Type } from '@core/utils/typeboxHelpers'
import { formatDate, t as translateNow, useFormat, useT, type TranslationKey } from '@admin/i18n'
import { AdminPageLayout } from '@admin/layouts/AdminPageLayout'
import { useLocation } from '@admin/lib/routing'
import { useAsyncResource } from '@admin/lib/useAsyncResource'
import { capabilityLabel } from '@admin/shared/CapabilityPicker'
import { DirectoryInspector } from '@admin/shared/Directory/DirectoryInspector'
import { StepUpCancelledMessage, useStepUp } from '@admin/shared/StepUp'
import { cn } from '@ui/cn'
import { Alert } from '@ui/components/Alert'
import { Button } from '@ui/components/Button'
import { DataTable, DataTableHead, DataTableBody, DataTableRow, DataTableHeader, DataTableCell } from '@ui/components/DataTable'
import { Dialog } from '@ui/components/Dialog'
import { EmptyState } from '@ui/components/EmptyState'
import { Heading } from '@ui/components/Heading'
import { Text } from '@ui/components/Text'
import { pushToast } from '@ui/components/Toast'
import { CreateServiceAccountDialog } from './CreateServiceAccountDialog'
import { ServiceAccountLifetime } from './ServiceAccountLifetime'
import { RecentActivity } from './RecentActivity'
import styles from './ServiceAccounts.module.css'
import directory from '@admin/shared/Directory/Directory.module.css'
import layout from '@admin/shared/SettingsWorkspace/WorkspaceSection.module.css'

const base = '/admin/api/cms/service-accounts'
const IdSchema = Type.Object({ id: Type.String() })
const DATE_OPTIONS: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' }
function statusKey(account: ServiceAccount): TranslationKey {
  if (account.revoked) return 'ai.cli.status.revoked'
  if (account.expired) return 'ai.cli.status.expired'
  return account.connected ? 'ai.cli.status.connected' : 'ai.cli.status.awaiting'
}
function useOverview() {
  const t = useT()
  const resource = useAsyncResource(signal => apiRequest(base, { schema: ServiceOverviewSchema, signal }), [], { fallbackError: t('ai.cli.loadError') })
  const { refresh } = resource
  useEffect(() => {
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [refresh])
  return resource
}
function report(titleKey: TranslationKey, err: unknown) {
  if (err instanceof Error && err.message === StepUpCancelledMessage) return
  const title = translateNow(titleKey)
  pushToast({ kind: 'error', title, body: getErrorMessage(err, title) })
}
function agentPrompt(origin: string, account: string, filename: string) {
  const quote = (s: string) => "'" + s.replaceAll("'", "'\\''") + "'"
  return [
    'Check whether the Instatic CLI is installed with instatic --version.',
    'If its version does not match ' + filename.slice('instatic-cli-'.length, -'.tgz'.length) + ' or it is missing, ask me for approval before installing this version:',
    'bun add --global ' + quote(origin + base + '/' + filename),
    'Then run this command and wait for me to approve the connection in my browser:',
    'instatic connect ' + quote(origin) + ' --account ' + account,
    'Use --account ' + account + ' on subsequent commands. Run instatic whoami to check your permissions. Use instatic api lookup to find an operation, then instatic api describe METHOD PATH with the returned method and path to see its inputs and command. For page edits, use instatic canvas read with page IDs or /slugs and --branch ID to get revisions together. Use the revision from a save or read with instatic canvas edit. Use instatic canvas inspect PAGE --branch ID --viewport WIDTHxHEIGHT and open the PNG to check visual changes. Use instatic canvas modules for module schemas and instatic canvas collection TABLE --branch ID for a bound listing example. Test search, detail links and scripts with instatic visit /PATH --branch ID. Run instatic --help for syntax. Report the result here.',
  ].join('\n')
}

const inspectorId = 'service-account-inspector'

function AccountStatus({ account }: { account: ServiceAccount }) {
  const t = useT()
  const inactive = account.revoked || account.expired
  return <span className={directory.status} data-tone={inactive ? 'neutral' : account.connected ? undefined : 'warning'}>{t(statusKey(account))}</span>
}

function AccountFacts({ account }: { account: ServiceAccount }) {
  const t = useT()
  const format = useFormat()
  return <dl className={directory.facts}>
    <div><dt>{t('ai.cli.colExpires')}</dt><dd><time dateTime={account.expiresAt}>{format.date(new Date(account.expiresAt), DATE_OPTIONS)}</time></dd></div>
    <div><dt>{t('ai.cli.colPermissions')}</dt><dd>{account.capabilities.map(capabilityLabel).join(', ')}</dd></div>
  </dl>
}

export function ServiceAccountsTab({ accountId, onSelect }: { accountId: string | null; onSelect: (id?: string) => void }) {
  const t = useT()
  const format = useFormat()
  const overview = useOverview()
  const { runStepUp } = useStepUp()
  const pairing = new URLSearchParams(useLocation().search).get('pairing')
  const id = pairing ? null : accountId
  const selectedRow = useRef<HTMLButtonElement>(null)
  const [dialog, setDialog] = useState<'create' | 'renew' | 'revoke' | null>(null)
  const [ttl, setTtl] = useState('8')
  const [busy, setBusy] = useState(false)
  const account = overview.data?.accounts.find(a => a.id === id)
  const origin = overview.data?.origin
  const prompt = account && origin && overview.data ? agentPrompt(origin, account.id, overview.data.cliFilename) : ''
  const create = <Button variant="primary" disabled={!origin} onClick={() => setDialog('create')}>{t('ai.cli.create')}</Button>

  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt)
      pushToast({ kind: 'success', title: translateNow('ai.cli.promptCopied') })
    } catch (err) {
      report('ai.cli.promptCopyFailed', err)
    }
  }
  async function renew() {
    if (!account || busy) return
    setBusy(true)
    try {
      const receipt = await runStepUp(() => apiRequest(base + '/' + account.id + '/renew', {
        method: 'POST', body: { ttlHours: Number(ttl) }, schema: ServiceRenewalReceiptSchema,
      }))
      setDialog(null)
      pushToast({
        kind: 'success',
        title: translateNow('ai.cli.renewed'),
        body: translateNow('ai.cli.renewedBody', { date: formatDate(new Date(receipt.expiresAt), DATE_OPTIONS) }),
      })
    } catch (err) { report('ai.cli.renewFailed', err) }
    finally { setBusy(false); overview.refresh() }
  }
  async function revoke() {
    if (!account) return
    setBusy(true)
    try {
      await apiRequest(base + '/' + account.id, { method: 'DELETE' })
      setDialog(null)
      overview.refresh()
    } catch (err) { report('ai.cli.revokeFailed', err) }
    setBusy(false)
  }
  return <div className={directory.directory} data-split={Boolean(account)}>
    <div className={directory.list}>
      {pairing === 'failed' && <Alert tone="danger">{t('ai.cli.pairingFailed')}</Alert>}
      {pairing === 'declined' && <Text variant="muted">{t('ai.cli.pairingDeclined')}</Text>}
      {overview.error && <Alert tone="danger">{overview.error}</Alert>}
      {overview.loading && !overview.data && <div role="status"><Text variant="muted">{t('ai.cli.loading')}</Text></div>}
      {overview.data && !origin && <Alert tone="warning">{t('ai.cli.publicOrigin')}</Alert>}
      {overview.data && (overview.data.accounts.length ? <>
        <div className={directory.toolbar}>{create}</div>
        <DataTable aria-label={t('ai.cli.tableLabel')} className={directory.table} density="compact">
          <DataTableHead><DataTableRow>
            <DataTableHeader>{t('ai.cli.colConnection')}</DataTableHeader>
            <DataTableHeader className={directory.accessColumn}>{t('ai.cli.colPermissions')}</DataTableHeader>
            <DataTableHeader className={directory.statusColumn}>{t('ai.cli.colStatus')}</DataTableHeader>
            <DataTableHeader className={directory.loginColumn}>{t('ai.cli.colExpires')}</DataTableHeader>
          </DataTableRow></DataTableHead>
          <DataTableBody>{overview.data.accounts.map(a => <DataTableRow key={a.id} aria-current={id === a.id}>
            <DataTableCell><Button className={directory.select} variant="ghost" aria-controls={id === a.id ? inspectorId : undefined}
              aria-expanded={id === a.id} ref={id === a.id ? selectedRow : undefined} onClick={() => onSelect(a.id)}>
              <span className={directory.identityText}><strong>{a.label}</strong></span>
            </Button></DataTableCell>
            <DataTableCell className={directory.accessColumn}>{a.capabilities.length}</DataTableCell>
            <DataTableCell className={directory.statusColumn}><AccountStatus account={a} /></DataTableCell>
            <DataTableCell className={directory.loginColumn}>{format.date(new Date(a.expiresAt), DATE_OPTIONS)}</DataTableCell>
          </DataTableRow>)}</DataTableBody>
        </DataTable>
      </> : <EmptyState variant="centered" icon={<CodeIcon size={22} />} title={t('ai.cli.emptyTitle')}
        description={t('ai.cli.emptyBody')} action={create} />)}
    </div>
    {account && <DirectoryInspector key={account.id} id={inspectorId} label={t('ai.cli.detailsLabel')} onClose={() => {
      selectedRow.current?.focus({ preventScroll: true })
      onSelect()
    }}
      heading={<div className={directory.identityText}><Heading level={3}>{account.label}</Heading></div>}
      status={<AccountStatus account={account} />}>
      <AccountFacts account={account} />
      {!account.revoked && <div className={styles.stack}>
        {!account.expired && !account.connected && prompt && <Text variant="muted" size="sm">{t('ai.cli.promptHint')}</Text>}
        <div className={cn(directory.actions, styles.inspectorActions)}>
          {account.expired
            ? <Button variant="primary" onClick={() => { setTtl('8'); setDialog('renew') }}>{t('ai.cli.renew')}</Button>
            : <Button variant={account.connected ? 'secondary' : 'primary'} disabled={!prompt} onClick={copy}><CopySolidIcon size={14} />{t('ai.cli.copyPrompt')}</Button>}
          <Button variant="destructive" onClick={() => setDialog('revoke')}>{t('ai.cli.revoke')}</Button>
        </div>
      </div>}
      <RecentActivity account={account} refreshStatus={overview.refresh} />
    </DirectoryInspector>}
    {dialog === 'create' && <CreateServiceAccountDialog onClose={() => setDialog(null)} onCreate={async grant => {
      try {
        const result = await runStepUp(() => apiRequest(base, { method: 'POST', schema: IdSchema, body: grant }))
        onSelect(result.id)
        setDialog(null)
        overview.refresh()
      } catch (err) { report('ai.cli.createFailed', err) }
    }} />}
    {dialog === 'renew' && account && !account.revoked && account.expired && <Dialog open size="sm" title={t('ai.cli.renew')} onClose={() => { if (!busy) setDialog(null) }}
      footer={<>
        <Button variant="secondary" disabled={busy} onClick={() => setDialog(null)}>{t('common.cancel')}</Button>
        <Button variant="primary" busy={busy} onClick={renew}>{t('ai.cli.renew')}</Button>
      </>}>
      <div className={styles.group}>
        <Text size="sm">{t('ai.cli.renewBodyBefore')}<strong>{account.label}</strong>{t('ai.cli.renewBodyAfter')}</Text>
        <ServiceAccountLifetime value={ttl} onChange={setTtl} />
      </div>
    </Dialog>}
    {dialog === 'revoke' && account && <Dialog open tone="danger" size="sm" title={t('ai.cli.revokeTitle')} onClose={() => { if (!busy) setDialog(null) }}
      footer={<>
        <Button variant="secondary" disabled={busy} onClick={() => setDialog(null)}>{t('common.cancel')}</Button>
        <Button variant="destructive" disabled={busy} onClick={revoke}>{t('ai.cli.revoke')}</Button>
      </>}>
      <Text>{t('ai.cli.revokeBodyBefore')}<strong>{account.label}</strong>{t('ai.cli.revokeBodyAfter')}</Text>
    </Dialog>}
  </div>
}

export function ServiceConsent() {
  const t = useT()
  const overview = useOverview()
  const query = new URLSearchParams(useLocation().search)
  const { runStepUp } = useStepUp()
  const [busy, setBusy] = useState(false)
  const account = overview.data?.accounts.find(a => a.id === query.get('account'))
  const port = Number(query.get('port'))
  const state = query.get('state') ?? ''
  const challenge = query.get('challenge') ?? ''
  const valid = account && !account.revoked && !account.expired &&
    Number.isInteger(port) && port > 0 && port < 65536 && [state, challenge].every(s => /^[A-Za-z0-9_-]{43}$/.test(s))
  function returnToCli(result: Record<string, string>) {
    const callback = new URL('http://127.0.0.1:' + port + '/callback')
    callback.search = new URLSearchParams({ ...result, state }).toString()
    window.location.assign(callback.href)
  }
  async function approve() {
    if (!valid) return
    setBusy(true)
    try {
      const { code } = await runStepUp(() => apiRequest(base + '/' + account.id + '/approve', {
        method: 'POST', body: { challenge }, schema: ServiceCodeSchema,
      }))
      returnToCli({ code })
    } catch (err) { report('ai.cli.consent.authorizeFailed', err) }
    setBusy(false)
  }

  return <AdminPageLayout workspace="ai" mode="workspace">
    <section className={cn(styles.consent, styles.stack, layout.detailCard)} aria-label={t('ai.cli.consent.label')}>
      {overview.loading && !overview.data ? <Text variant="muted">{t('ai.cli.consent.loading')}</Text> : valid ? <>
        <header className={directory.identityText}>
          <Text variant="muted" size="sm">{t('ai.cli.consent.requestLabel')}</Text>
          <Heading level={3}>{account.label}</Heading>
        </header>
        <div className={styles.group}>
          <Text variant="muted">{t('ai.cli.consent.codeHint')}</Text>
          <Text variant="mono" size="lg">{state.slice(0, 8)}</Text>
        </div>
        <AccountFacts account={account} />
        {account.connected && <Alert tone="warning">{t('ai.cli.consent.replaceWarning')}</Alert>}
        <div className={styles.actions}>
          <Button variant="primary" disabled={busy} onClick={approve}>{t('ai.cli.consent.authorize')}</Button>
          <Button variant="secondary" disabled={busy} onClick={() => returnToCli({ error: 'access_denied' })}>{t('common.cancel')}</Button>
        </div>
      </> : <Alert tone="warning">{overview.error ?? t('ai.cli.consent.invalid')}</Alert>}
    </section>
  </AdminPageLayout>
}
