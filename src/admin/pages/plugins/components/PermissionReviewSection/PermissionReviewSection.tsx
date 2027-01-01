/**
 * PermissionReviewSection — pre-install / pre-upgrade permission consent UI.
 *
 * For a fresh install: lists every requested permission with its label
 * and description.
 *
 * For an upgrade: computes the diff against the previously-granted set
 * and renders three status classes:
 *
 *   • new      — listed first with a "NEW" badge + warning tint. These
 *                are the permissions a malicious upgrade would slip in
 *                without notice if we silently re-approved everything.
 *                The user MUST see and consciously approve them.
 *   • existing — already approved on the prior install. Shown for full
 *                context but visually de-emphasised.
 *   • dropped  — previously granted but not requested by the new manifest;
 *                the host will auto-revoke them. Shown as informational.
 *
 * If the upgrade adds zero new permissions, we render a quick reassurance
 * banner ("No new permissions in this update") so the user can confirm
 * with confidence.
 *
 * Also lists the manifest's `appScopes`: what an app a site member signed in
 * to may later be allowed to do through the plugin. Over an existing install
 * each is marked new, reworded, unchanged or removed (`diffPluginAppScopes`):
 * a member allowed a scope in the words of its description, so the server
 * withdraws the reworded and removed ones at the update, and the owner is
 * told before confirming. The "no new permissions" reassurance is withheld
 * whenever the scopes differ.
 *
 * Also displays `networkAllowedHosts` from the manifest in its own section.
 * Permissions describe broad CMS capabilities ("inject scripts"); the
 * host list describes the concrete remote origins those scripts will talk
 * to (e.g. `threejs.org`, `*.cdn.example.com`). Both dimensions are
 * security-relevant: a plugin with `frontend.assets` plus an unexpected
 * allowlist entry can exfiltrate visitor data to that host. Showing both
 * before activation is the only way the operator can make an informed
 * decision.
 *
 * `frontend.origins` gets the same treatment in a third section: each host a
 * plugin may load scripts or embed frames from on published pages is listed
 * in plain words, and an upgrade that adds one flags it as new.
 *
 * `mail.templates` is the fourth: each email the plugin can send is listed
 * with its subject and body, shown in the same script-less frame the Email
 * workspace previews with. An upgrade that adds a template or changes the
 * wording of one flags it, because approving a plugin's email is approving
 * what it says in the site's name.
 */
import { Alert } from '@ui/components/Alert'
import { useT, type TranslationKey } from '@admin/i18n'
import { lt as semverLt } from 'semver'
import { Button } from '@ui/components/Button'
import {
  permissionDescription,
  type PluginAppScope,
  type PluginFrontendOrigins,
  type PluginMailTemplateDeclaration,
  type PluginManifest,
  type PluginPermission,
} from '@core/plugin-sdk'
import { diffPluginAppScopes, type PluginAppScopeChange, type PluginAppScopeDiffRow } from '@core/members'
import { renderMailTemplate, sampleMailVariables } from '@core/mail'
import { permissionLabel } from '@core/plugins/manifest'
import { pluginMailTemplateKey } from '@core/plugins/manifestMail'
import {
  computePermissionDiff,
  type PermissionDiffRow,
  type PermissionDiffStatus,
} from './computePermissionDiff'
import styles from './PermissionReviewSection.module.css'

interface PermissionReviewPending {
  manifest: PluginManifest
  upgradeFromVersion?: string
  previouslyGrantedPermissions?: PluginPermission[]
  /**
   * The previously-installed manifest's `networkAllowedHosts` (when this is
   * an upgrade). Used to flag hosts the upgrade adds compared to what the
   * operator already approved — a moved-or-added external dependency is
   * exactly the kind of supply-chain attack the consent screen should catch.
   */
  previousNetworkAllowedHosts?: string[]
  /**
   * The previously-installed manifest's `appScopes`. A scope the new
   * manifest removes or rewords is withdrawn at the update, so the review
   * marks each one.
   */
  previousAppScopes?: PluginAppScope[]
  /**
   * The previously-installed manifest's `frontend.origins` (when this is an
   * upgrade), so a script or frame origin the upgrade adds shows as new.
   */
  previousFrontendOrigins?: PluginFrontendOrigins
  /**
   * The previously-installed manifest's `mail.templates` (when this is an
   * upgrade), so a template the upgrade adds or rewords shows as such.
   */
  previousMailTemplates?: PluginMailTemplateDeclaration[]
}

type MailTemplateStatus = 'new' | 'changed' | 'existing'

/** How a template in the new manifest compares with the installed one's. */
function mailTemplateStatus(
  template: PluginMailTemplateDeclaration,
  previous: readonly PluginMailTemplateDeclaration[] | undefined,
): MailTemplateStatus {
  const before = previous?.find((candidate) => candidate.key === template.key)
  if (!before) return 'new'
  // Everything the owner approved: what it says, what it is called, and what
  // each variable is (a `text` variable turned `link` can carry an address).
  const approved = (declaration: PluginMailTemplateDeclaration) =>
    JSON.stringify([
      declaration.subject,
      declaration.body,
      declaration.label,
      declaration.description,
      declaration.variables.map((variable) => [variable.name, variable.kind ?? 'text']).sort(),
    ])
  return approved(before) === approved(template) ? 'existing' : 'changed'
}

const MAIL_TEMPLATE_BADGE: Record<MailTemplateStatus, TranslationKey> = {
  new: 'plugins.permission.mailBadge.new',
  changed: 'plugins.permission.mailBadge.changed',
  existing: 'plugins.permission.mailBadge.existing',
}

type HostDiffStatus = 'new' | 'existing' | 'dropped'

interface HostDiffRow {
  host: string
  status: HostDiffStatus
}

function diffHostList(
  next: readonly string[],
  previous: readonly string[] | undefined,
  isUpgrade: boolean,
): HostDiffRow[] {
  const previousSet = new Set(previous ?? [])
  const nextSet = new Set(next)
  const rows: HostDiffRow[] = []
  for (const host of next) {
    const status: HostDiffStatus = !isUpgrade || !previousSet.has(host) ? 'new' : 'existing'
    rows.push({ host, status })
  }
  if (isUpgrade) {
    for (const host of previous ?? []) {
      if (!nextSet.has(host)) rows.push({ host, status: 'dropped' })
    }
  }
  // Sort: new first, then existing, then dropped — same order the
  // permission diff list uses for consistency.
  const order: Record<HostDiffStatus, number> = { new: 0, existing: 1, dropped: 2 }
  return rows.sort((a, b) => order[a.status] - order[b.status] || a.host.localeCompare(b.host))
}

interface PermissionReviewSectionProps {
  pending: PermissionReviewPending
  uploading: boolean
  onCancel: () => void
  onConfirm: () => void
}

function statusBadgeClass(status: PermissionDiffStatus): string {
  if (status === 'new') return styles.badgeNew
  if (status === 'existing') return styles.badgeExisting
  return styles.badgeDropped
}

function statusBadgeKey(status: PermissionDiffStatus): TranslationKey {
  if (status === 'new') return 'plugins.permission.badgeNew'
  if (status === 'existing') return 'plugins.permission.badgeExisting'
  return 'plugins.permission.badgeDropped'
}

const APP_SCOPE_BADGE: Record<PluginAppScopeChange, { labelKey: TranslationKey; className: string }> = {
  new: { labelKey: 'plugins.permission.scopeBadge.new', className: styles.badgeNew },
  changed: { labelKey: 'plugins.permission.scopeBadge.changed', className: styles.badgeNew },
  unchanged: { labelKey: 'plugins.permission.scopeBadge.unchanged', className: styles.badgeExisting },
  removed: { labelKey: 'plugins.permission.scopeBadge.removed', className: styles.badgeDropped },
}

/** The row tint the permission rows use, for an app scope's change. */
const APP_SCOPE_ROW_STATUS: Record<PluginAppScopeChange, PermissionDiffStatus> = {
  new: 'new',
  changed: 'new',
  unchanged: 'existing',
  removed: 'dropped',
}

export function PermissionReviewSection({
  pending,
  uploading,
  onCancel,
  onConfirm,
}: PermissionReviewSectionProps) {
  const t = useT()
  // Three cases, not two. `upgradeFromVersion` is now set whenever the plugin
  // is already installed, so compare it to tell an upgrade from a reinstall of
  // the same build — and from a downgrade, which the server refuses outright
  // (install.ts) and which used to be described here as an update that would
  // migrate and re-activate.
  const installedVersion = pending.upgradeFromVersion
  const isInstalled = Boolean(installedVersion)
  const isReinstall = isInstalled && installedVersion === pending.manifest.version
  const isDowngrade =
    isInstalled && !isReinstall && semverLt(pending.manifest.version, installedVersion!)
  const isUpgrade = isInstalled && !isReinstall && !isDowngrade
  const rows: PermissionDiffRow[] = isInstalled
    ? computePermissionDiff(
        pending.manifest.permissions,
        pending.previouslyGrantedPermissions,
      )
    : pending.manifest.permissions.map<PermissionDiffRow>((permission) => ({
        permission,
        // For fresh installs we still annotate "new" so the row styling
        // shows up consistently — but don't show the "Already approved"
        // / "No longer requested" branches that don't apply.
        status: 'new',
      }))

  const newCount = rows.filter((row) => row.status === 'new').length

  // App scopes are compared whenever the plugin is already installed, a
  // reinstall of the same version included: the server withdraws on what the
  // two manifests say, not on the version number.
  const comparesAppScopes = isInstalled && !isDowngrade
  const declaredAppScopes = pending.manifest.appScopes ?? []
  const appScopeRows: PluginAppScopeDiffRow[] = comparesAppScopes
    ? diffPluginAppScopes(pending.previousAppScopes ?? [], declaredAppScopes)
    : declaredAppScopes.map((scope) => ({ ...scope, status: 'new' }))
  const withdrawnAppScopeCount = comparesAppScopes
    ? appScopeRows.filter((row) => row.status === 'changed' || row.status === 'removed').length
    : 0
  const appScopesDiffer = comparesAppScopes && appScopeRows.some((row) => row.status !== 'unchanged')
  const originGroups = [
    {
      kind: 'scripts',
      phraseKey: 'plugins.permission.phraseScripts' as const,
      rows: diffHostList(
        pending.manifest.frontend?.origins?.scripts ?? [],
        pending.previousFrontendOrigins?.scripts,
        isUpgrade,
      ),
    },
    {
      kind: 'frames',
      phraseKey: 'plugins.permission.phraseFrames' as const,
      rows: diffHostList(
        pending.manifest.frontend?.origins?.frames ?? [],
        pending.previousFrontendOrigins?.frames,
        isUpgrade,
      ),
    },
  ] as const
  const mailTemplates = (pending.manifest.mail?.templates ?? []).map((template) => ({
    template,
    status: isUpgrade ? mailTemplateStatus(template, pending.previousMailTemplates) : ('new' as const),
    preview: renderMailTemplate(
      {
        key: pluginMailTemplateKey(pending.manifest.id, template.key),
        subject: template.subject,
        body: template.body,
        variables: template.variables,
      },
      { 'site.name': t('plugins.permission.sampleSiteName'), 'site.url': '', ...sampleMailVariables(template.variables) },
    ),
  }))
  const changedMailCount = isUpgrade ? mailTemplates.filter((row) => row.status !== 'existing').length : 0
  const originRowCount = originGroups.reduce((count, group) => count + group.rows.length, 0)
  const newOriginCount = isUpgrade
    ? originGroups.reduce((count, group) => count + group.rows.filter((row) => row.status === 'new').length, 0)
    : 0

  // `editor.code` means the host will dynamically import plugin JavaScript
  // into the admin window — unsandboxed, with full admin-session privileges.
  // That deserves its own unmissable callout on top of the permission row.
  const runsUnsandboxedCode = pending.manifest.permissions.includes('editor.code')
  const hasAppPages = pending.manifest.adminPages.some((page) => page.content.kind === 'app')
  const hasEditorEntrypoint = Boolean(pending.manifest.entrypoints?.editor)

  return (
    <section
      className={styles.review}
      aria-labelledby="plugin-permissions-title"
    >
      <div>
        <h2 id="plugin-permissions-title">
          {isReinstall
            ? t('plugins.permission.headingReinstall', { name: pending.manifest.name })
            : isDowngrade
              ? t('plugins.permission.headingDowngrade', { name: pending.manifest.name })
              : isUpgrade
                ? t('plugins.permission.headingUpgrade', { name: pending.manifest.name })
                : t('plugins.permission.headingReview', { name: pending.manifest.name })}
        </h2>
        <p>
          {isReinstall
            ? t('plugins.permission.descReinstall', { version: pending.manifest.version })
            : isDowngrade
              ? t('plugins.permission.descDowngrade', {
                  name: pending.manifest.name,
                  installed: installedVersion ?? '',
                  version: pending.manifest.version,
                })
              : isUpgrade
                ? t('plugins.permission.descUpgrade', {
                    installed: installedVersion ?? '',
                    version: pending.manifest.version,
                  })
                : rows.length > 0
                  ? t('plugins.permission.descRequestsAccess', { name: pending.manifest.name })
                  : t('plugins.permission.descReady', { name: pending.manifest.name })}
        </p>
      </div>

      {runsUnsandboxedCode && (
        <Alert tone="danger" data-testid="unsandboxed-code-alert">
          <span>
            {t('plugins.permission.unsandboxedLead')}
            <strong>{t('plugins.permission.unsandboxedStrong')}</strong>
            {hasEditorEntrypoint && hasAppPages
              ? t('plugins.permission.unsandboxedBoth')
              : hasAppPages
                ? t('plugins.permission.unsandboxedPages')
                : t('plugins.permission.unsandboxedEditor')}
            {t('plugins.permission.unsandboxedTail')}
          </span>
        </Alert>
      )}

      {isUpgrade && newCount > 0 && (
        <Alert tone="warning" data-testid="permission-diff-alert">
          {t('plugins.permission.diffRequestsPrefix')}
          <strong>{t('plugins.permission.diffCount', { count: newCount })}</strong>
          {t('plugins.permission.diffRequestsSuffix')}
        </Alert>
      )}

      {withdrawnAppScopeCount > 0 && (
        <Alert tone="warning" data-testid="app-scope-diff-alert">
          {t('plugins.permission.scopeDiffBefore', {
            action: isReinstall
              ? t('plugins.permission.scopeActionReinstall')
              : t('plugins.permission.scopeActionUpdate'),
          })}
          <strong>
            {t('plugins.permission.scopeDiffCount', { count: withdrawnAppScopeCount })}
          </strong>
          {t('plugins.permission.scopeDiffAfter')}
        </Alert>
      )}

      {isUpgrade && newCount === 0 && rows.length > 0 && !appScopesDiffer && (
        <Alert data-testid="permission-diff-noop">
          {t('plugins.permission.noNew')}
        </Alert>
      )}

      {rows.length === 0 && (
        <Alert data-testid="permission-review-empty">
          {t('plugins.permission.noPermissions')}
        </Alert>
      )}

      {rows.length > 0 && (
        <ul className={styles.list}>
          {rows.map((row) => (
            <li
              key={`${row.permission}:${row.status}`}
              className={styles.row}
              data-status={row.status}
              data-permission={row.permission}
            >
              <div className={styles.label}>
                <strong>{permissionLabel(row.permission)}</strong>
                {isUpgrade && (
                  <span className={`${styles.badge} ${statusBadgeClass(row.status)}`}>
                    {t(statusBadgeKey(row.status))}
                  </span>
                )}
              </div>
              <span className={styles.description}>
                {permissionDescription(row.permission)}
              </span>
            </li>
          ))}
        </ul>
      )}

      {(() => {
        const hostRows = diffHostList(
          pending.manifest.networkAllowedHosts ?? [],
          pending.previousNetworkAllowedHosts,
          isUpgrade,
        )
        if (hostRows.length === 0) return null
        return (
          <div
            className={styles.networkSection}
            data-testid="permission-review-network-hosts"
          >
            <div className={styles.networkHeader}>
              <strong>{t('plugins.permission.externalHostsTitle')}</strong>
              <span className={styles.description}>
                {t('plugins.permission.externalHostsDescription')}
              </span>
            </div>
            <ul className={styles.list}>
              {hostRows.map((row) => (
                <li
                  key={`${row.host}:${row.status}`}
                  className={styles.row}
                  data-status={row.status}
                  data-network-host={row.host}
                >
                  <div className={styles.label}>
                    <code>{row.host}</code>
                    {isUpgrade && (
                      <span className={`${styles.badge} ${statusBadgeClass(row.status)}`}>
                        {t(statusBadgeKey(row.status))}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )
      })()}

      {appScopeRows.length > 0 && (
        <div className={styles.networkSection} data-testid="permission-review-app-scopes">
          <div className={styles.networkHeader}>
            <strong>{t('plugins.permission.appScopesTitle')}</strong>
            <span className={styles.description}>
              {t('plugins.permission.appScopesDescription')}
            </span>
          </div>
          <ul className={styles.list}>
            {appScopeRows.map((scope) => (
              <li
                key={scope.name}
                className={styles.row}
                data-status={APP_SCOPE_ROW_STATUS[scope.status]}
                data-app-scope={scope.name}
                data-app-scope-status={scope.status}
              >
                <div className={styles.label}>
                  <span>{scope.description}</span>
                  {comparesAppScopes && (
                    <span className={`${styles.badge} ${APP_SCOPE_BADGE[scope.status].className}`}>
                      {t(APP_SCOPE_BADGE[scope.status].labelKey)}
                    </span>
                  )}
                </div>
                {scope.was !== undefined && (
                  <span className={styles.description}>
                    {t('plugins.permission.membersAllowedAs', { wording: scope.was })}
                  </span>
                )}
                <span className={styles.description}>
                  <code>{`plugin:${pending.manifest.id}:${scope.name}`}</code>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {originRowCount > 0 && (
        <div
          className={styles.networkSection}
          data-testid="permission-review-frontend-origins"
        >
          <div className={styles.networkHeader}>
            <strong>{t('plugins.permission.frontendOriginsTitle')}</strong>
            <span className={styles.description}>
              {t('plugins.permission.frontendOriginsDescription')}
            </span>
          </div>
          {isUpgrade && newOriginCount > 0 && (
            <Alert tone="warning" data-testid="frontend-origins-diff-alert">
              {t('plugins.permission.frontendOriginsAlertPrefix')}
              <strong>
                {t('plugins.permission.frontendOriginsAlertCount', { count: newOriginCount })}
              </strong>
              {t('plugins.permission.frontendOriginsAlertSuffix')}
            </Alert>
          )}
          <ul className={styles.list}>
            {originGroups.flatMap((group) =>
              group.rows.map((row) => (
                <li
                  key={`${group.kind}:${row.host}:${row.status}`}
                  className={styles.row}
                  data-status={row.status}
                  data-frontend-origin={row.host}
                  data-frontend-origin-kind={group.kind}
                >
                  <div className={styles.label}>
                    <span>
                      {t(group.phraseKey)} <code>{row.host}</code>
                    </span>
                    {isUpgrade && (
                      <span className={`${styles.badge} ${statusBadgeClass(row.status)}`}>
                        {t(statusBadgeKey(row.status))}
                      </span>
                    )}
                  </div>
                  {row.host.startsWith('*.') && row.status !== 'dropped' && (
                    <span className={styles.wildcardWarning} data-testid="frontend-origin-wildcard-warning">
                      {t('plugins.permission.wildcardBefore')}
                      <code>{row.host.slice(2)}</code>
                      {t('plugins.permission.wildcardAfter')}
                    </span>
                  )}
                </li>
              )),
            )}
          </ul>
        </div>
      )}

      {mailTemplates.length > 0 && (
        <div className={styles.networkSection} data-testid="permission-review-mail-templates">
          <div className={styles.networkHeader}>
            <strong>
              {t('plugins.permission.mailTemplatesCount', { count: mailTemplates.length })}
            </strong>
            <span className={styles.description}>
              {t('plugins.permission.mailTemplatesDescription')}
            </span>
          </div>
          {changedMailCount > 0 && (
            <Alert tone="warning" data-testid="mail-templates-diff-alert">
              <span>
                {t('plugins.permission.mailTemplatesChangedPrefix')}
                <strong>
                  {t('plugins.permission.mailTemplatesChangedCount', { count: changedMailCount })}
                </strong>
                {t('plugins.permission.mailTemplatesChangedSuffix')}
              </span>
            </Alert>
          )}
          <ul className={styles.list}>
            {mailTemplates.map(({ template, status, preview }) => (
              <li
                key={template.key}
                className={styles.row}
                data-mail-template={template.key}
                data-status={status === 'existing' ? 'existing' : isUpgrade ? 'new' : undefined}
                data-mail-status={status}
              >
                <div className={styles.label}>
                  <span>{template.label}</span>
                  {isUpgrade && (
                    <span className={`${styles.badge} ${status === 'existing' ? styles.badgeExisting : styles.badgeNew}`}>
                      {t(MAIL_TEMPLATE_BADGE[status])}
                    </span>
                  )}
                </div>
                <span className={styles.description}>{template.description}</span>
                <details className={styles.mailPreview} open={isUpgrade && status !== 'existing'}>
                  <summary>{t('plugins.permission.readEmail')}</summary>
                  <p className={styles.mailSubject}>{preview.subject}</p>
                  <iframe
                    className={styles.mailBody}
                    title={t('plugins.permission.emailFrameTitle', { label: template.label })}
                    sandbox=""
                    srcDoc={preview.html}
                  />
                </details>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={styles.actions}>
        <Button
          variant="secondary"
          size="sm"
          onClick={onCancel}
        >
          <span>{t('common.cancel')}</span>
        </Button>
        <Button
          variant="primary"
          size="sm"
          // A downgrade is refused by the server before anything is written,
          // so offering the button only buys the operator a round trip and an
          // error banner.
          disabled={uploading || isDowngrade}
          onClick={onConfirm}
        >
          <span>
            {uploading
              ? isReinstall
                ? t('plugins.permission.actionReinstalling')
                : isUpgrade
                  ? t('plugins.permission.actionUpdating')
                  : t('plugins.permission.actionInstalling')
              : isDowngrade
                ? t('plugins.permission.downgradeNotAllowed')
                : isReinstall
                  ? t('plugins.permission.actionReinstallVersion', { version: pending.manifest.version })
                  : isUpgrade
                    ? newCount > 0 || changedMailCount > 0
                      ? t('plugins.permission.actionApproveAndUpdate', {
                          count: newCount + changedMailCount,
                          version: pending.manifest.version,
                        })
                      : t('plugins.permission.actionUpdateTo', { version: pending.manifest.version })
                    : t('plugins.permission.actionApproveInstall')}
          </span>
        </Button>
      </div>
    </section>
  )
}
