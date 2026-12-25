/**
 * Sign-in for apps: the apps the site owner allows to sign a member in
 * (Instatic Desktop, for one). An app sends its client id and one of its
 * redirect addresses; the member approves on the "Approve an app" page
 * chosen in Member settings.
 */
import { useId, useState, type FormEvent } from 'react'
import { useT, t as translateNow } from '@admin/i18n'
import { useAsyncResource } from '@admin/lib/useAsyncResource'
import dialogStyles from '@admin/shared/dialogs/SiteCreateDialog/SiteCreateDialog.module.css'
import { StepUpCancelledMessage, useStepUp } from '@admin/shared/StepUp'
import { isMemberAppScope, pluginAppScopeText, type MemberApp, type MemberAppScopeOption } from '@core/members'
import { createCmsMemberApp, deleteCmsMemberApp, listCmsMemberApps } from '@core/persistence'
import { getErrorMessage } from '@core/utils/errorMessage'
import { Button } from '@ui/components/Button'
import { Checkbox } from '@ui/components/Checkbox'
import { Dialog } from '@ui/components/Dialog'
import { EmptyState } from '@ui/components/EmptyState'
import { Input, Textarea } from '@ui/components/Input'
import { pushToast } from '@ui/components/Toast'
import { CopySolidIcon } from 'pixel-art-icons/icons/copy-solid'
import { PlugSolidIcon } from 'pixel-art-icons/icons/plug-solid'
import styles from './Members.module.css'

const FORM_ID = 'member-app-form'
const MAX_REDIRECTS = 10

/** A scope in words. One no longer on offer (its plugin is gone) is shown by name. */
function scopeText(scope: string, options: readonly MemberAppScopeOption[]): string {
  const option = options.find((each) => each.scope === scope)
  if (!option) return translateNow('users.memberApps.scopeNoLongerOffered', { scope })
  return option.plugin ? pluginAppScopeText(option.plugin, option.text) : option.text
}

/** A new app starts with the built-in access; a plugin's is the owner's to add. */
function defaultScopes(options: readonly MemberAppScopeOption[]): string[] {
  return options.filter((option) => isMemberAppScope(option.scope)).map((option) => option.scope)
}

/** The server's rule, read early: https anywhere, http only on this machine. */
function redirectAllowed(raw: string): boolean {
  let url: URL
  try {
    url = new URL(raw)
  } catch (_err) {
    // Not an address at all.
    return false
  }
  if (url.username || url.password || url.hash) return false
  if (url.protocol === 'https:') return true
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  return url.protocol === 'http:' && (host === 'localhost' || host.endsWith('.localhost') || host.startsWith('127.') || host === '::1')
}

/** Why the form cannot be sent yet, or null when it can. */
function formBlocker(name: string, redirects: string[], scopes: readonly string[]): string | null {
  if (!name.trim()) return translateNow('users.memberApps.blockers.name')
  if (redirects.length === 0) return translateNow('users.memberApps.blockers.redirectsRequired')
  if (redirects.length > MAX_REDIRECTS) {
    return translateNow('users.memberApps.blockers.redirectsMax', { max: MAX_REDIRECTS })
  }
  if (!redirects.every(redirectAllowed)) return translateNow('users.memberApps.blockers.redirectsInvalid')
  if (scopes.length === 0) return translateNow('users.memberApps.blockers.scopesRequired')
  return null
}

function AppRow({
  app,
  scopeOptions,
  canManage,
  busy,
  onRemove,
}: {
  app: MemberApp
  scopeOptions: readonly MemberAppScopeOption[]
  canManage: boolean
  busy: boolean
  onRemove: () => void
}) {
  const t = useT()
  const [copied, setCopied] = useState(false)
  const [confirming, setConfirming] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(app.id)
      setCopied(true)
    } catch (_err) {
      // Clipboard access can be blocked; the id is on screen to copy by hand.
      setCopied(false)
    }
  }

  return (
    <li className={styles.app}>
      <div className={styles.appHead}>
        <strong className={styles.appName}>{app.name}</strong>
        {canManage && !confirming && (
          <Button type="button" variant="ghost" size="xs" disabled={busy} onClick={() => setConfirming(true)}>
            {t('common.remove')}
          </Button>
        )}
      </div>
      <dl className={styles.appFacts}>
        <dt>{t('users.memberApps.clientId')}</dt>
        <dd className={styles.appId}>
          <code>{app.id}</code>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            aria-label={t('users.memberApps.copyClientIdAria', { name: app.name })}
            onClick={() => void copy()}
          >
            <CopySolidIcon size={12} aria-hidden="true" />
            <span role="status">
              {copied ? t('users.shared.copied') : t('users.shared.copy')}
            </span>
          </Button>
        </dd>
        <dt>{t('users.memberApps.redirectsTo')}</dt>
        <dd>
          {app.redirectUris.map((uri) => (
            <code key={uri}>{uri}</code>
          ))}
        </dd>
        <dt>{t('users.memberApps.mayAskFor')}</dt>
        <dd>{app.scopes.map((scope) => scopeText(scope, scopeOptions)).join('; ')}</dd>
      </dl>
      {confirming && (
        <div
          className={styles.appConfirm}
          role="group"
          aria-label={t('users.memberApps.removeAppAria', { name: app.name })}
        >
          <p>{t('users.memberApps.removeConfirm', { name: app.name })}</p>
          <Button type="button" variant="secondary" size="xs" disabled={busy} onClick={() => setConfirming(false)}>
            {t('users.memberApps.keep')}
          </Button>
          <Button type="button" variant="destructive" size="xs" busy={busy} onClick={onRemove}>
            {t('users.memberApps.removeApp')}
          </Button>
        </div>
      )}
    </li>
  )
}

export function MemberAppsDialog({
  canManage,
  approvalPageLive,
  onClose,
}: {
  canManage: boolean
  /** Whether Member settings names a published "Approve an app" page. */
  approvalPageLive: boolean
  onClose: () => void
}) {
  const t = useT()
  const { runStepUp } = useStepUp()
  const registry = useAsyncResource((signal) => listCmsMemberApps(signal), [], {
    fallbackError: t('users.memberApps.errors.loadFailed'),
  })
  const apps = registry.data?.apps
  const scopeOptions = registry.data?.availableScopes ?? []
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('')
  const [redirectText, setRedirectText] = useState('')
  // Null until the owner touches a box: the built-in access is ticked to start with.
  const [chosenScopes, setChosenScopes] = useState<readonly string[] | null>(null)
  const scopes = chosenScopes ?? defaultScopes(scopeOptions)
  const idPrefix = useId()

  const redirects = [...new Set(redirectText.split('\n').map((line) => line.trim()).filter(Boolean))]
  const blocker = formBlocker(name, redirects, scopes)

  /** Run one change behind the password prompt, report a failure, and reload the list. */
  async function change(action: () => Promise<unknown>, failure: string, done: string): Promise<boolean> {
    setBusy(true)
    try {
      await runStepUp(action)
      registry.refresh()
      pushToast({ kind: 'success', title: done })
      return true
    } catch (err) {
      if (err instanceof Error && err.message === StepUpCancelledMessage) return false
      console.error(`[MemberAppsDialog] ${failure}:`, err)
      pushToast({
        kind: 'error',
        title: failure,
        body: getErrorMessage(err, translateNow('users.memberApps.errors.unknown')),
      })
      return false
    } finally {
      setBusy(false)
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (blocker || busy) return
    const appName = name.trim()
    const added = await change(
      () => createCmsMemberApp({ name: appName, redirectUris: redirects, scopes: [...scopes] }),
      translateNow('users.memberApps.errors.addFailed'),
      translateNow('users.memberApps.toast.added', { name: appName }),
    )
    if (!added) return
    setName('')
    setRedirectText('')
    setChosenScopes(null)
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('users.memberApps.title')}
      size="lg"
      footer={<Button variant="secondary" size="sm" type="button" onClick={onClose}>{t('common.close')}</Button>}
    >
      <div className={dialogStyles.form}>
        <p className={dialogStyles.hint}>
          {t('users.memberApps.intro')}
        </p>
        {!approvalPageLive && (
          <p role="status" className={styles.pageProblem}>
            {t('users.memberApps.approvalPageMissing')}
          </p>
        )}

        {registry.error && <p role="alert" className={dialogStyles.errorText}>{registry.error}</p>}
        {registry.loading && !apps && <p className={dialogStyles.hint}>{t('users.memberApps.loading')}</p>}
        {apps && apps.length === 0 && (
          <EmptyState
            variant="centered"
            icon={<PlugSolidIcon size={28} />}
            title={t('users.memberApps.emptyTitle')}
            description={
              canManage
                ? t('users.memberApps.emptyDescriptionAdmin')
                : t('users.memberApps.emptyDescriptionReadOnly')
            }
          />
        )}
        {apps && apps.length > 0 && (
          <ul className={styles.apps} aria-label={t('users.memberApps.listLabel')}>
            {apps.map((app) => (
              <AppRow
                key={app.id}
                app={app}
                scopeOptions={scopeOptions}
                canManage={canManage}
                busy={busy}
                onRemove={() =>
                  void change(
                    () => deleteCmsMemberApp(app.id),
                    translateNow('users.memberApps.errors.removeFailed'),
                    translateNow('users.memberApps.toast.removed', { name: app.name }),
                  )
                }
              />
            ))}
          </ul>
        )}

        {canManage && (
          <form id={FORM_ID} onSubmit={(event) => void handleSubmit(event)}>
            <fieldset className={dialogStyles.group}>
              <legend className={dialogStyles.groupTitle}>{t('users.memberApps.addTitle')}</legend>
              <div className={dialogStyles.field}>
                <label htmlFor={`${idPrefix}-name`} className={dialogStyles.label}>
                  {t('users.fields.name')}
                </label>
                <Input
                  id={`${idPrefix}-name`}
                  fieldSize="sm"
                  value={name}
                  maxLength={80}
                  disabled={busy}
                  onChange={(event) => setName(event.target.value)}
                  placeholder={t('users.memberApps.namePlaceholder')}
                />
                <p className={dialogStyles.hint}>{t('users.memberApps.nameHint')}</p>
              </div>
              <div className={dialogStyles.field}>
                <label htmlFor={`${idPrefix}-redirects`} className={dialogStyles.label}>
                  {t('users.memberApps.redirectAddresses')}
                </label>
                <Textarea
                  id={`${idPrefix}-redirects`}
                  fieldSize="sm"
                  monospace
                  rows={3}
                  value={redirectText}
                  disabled={busy}
                  onChange={(event) => setRedirectText(event.target.value)}
                  placeholder="http://127.0.0.1/callback"
                  spellCheck={false}
                  autoCapitalize="none"
                />
                <p className={dialogStyles.hint}>
                  {t('users.memberApps.redirectsHint')}
                </p>
              </div>
              <div className={dialogStyles.field}>
                <span className={dialogStyles.label}>{t('users.memberApps.mayAskForLabel')}</span>
                {scopeOptions.map((option) => (
                  <label key={option.scope} className={dialogStyles.checkboxRow}>
                    <Checkbox
                      checked={scopes.includes(option.scope)}
                      disabled={busy}
                      onCheckedChange={(checked) =>
                        setChosenScopes(
                          scopeOptions
                            .map((each) => each.scope)
                            .filter((each) => (each === option.scope ? checked : scopes.includes(each))),
                        )
                      }
                    />
                    <span>{scopeText(option.scope, scopeOptions)}</span>
                  </label>
                ))}
              </div>
              <div className={styles.appSubmit}>
                <Button variant="primary" size="sm" type="submit" disabled={blocker !== null} busy={busy}>
                  {t('users.memberApps.addApp')}
                </Button>
                {blocker && <p className={dialogStyles.hint} role="status">{blocker}</p>}
              </div>
            </fieldset>
          </form>
        )}
      </div>
    </Dialog>
  )
}
