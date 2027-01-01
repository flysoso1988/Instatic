/**
 * One member: who they are, what they can open (tags), where they are signed
 * in, what they did, and what an administrator can do about it.
 */
import { Alert } from '@ui/components/Alert'
import { useId, useState, type ReactNode, type FormEvent } from 'react'
import { useT, useFormat } from '@admin/i18n'
import { ChevronDownIcon } from 'pixel-art-icons/icons/chevron-down'
import { ChevronRightIcon } from 'pixel-art-icons/icons/chevron-right'
import { TrashSolidIcon } from 'pixel-art-icons/icons/trash-solid'
import directory from '@admin/shared/Directory/Directory.module.css'
import ld from '@admin/shared/ListDetail/ListDetail.module.css'
import { isGrantableMemberTag, type MemberConnectedApp, type MemberDetail, type MemberTagGrant } from '@core/members'
import { Button } from '@ui/components/Button'
import { Input } from '@ui/components/Input'
import { eventLabel, formatAgo, formatDate, formatDateTime, tagSourceLabel } from './memberText'
import styles from './Members.module.css'

export interface MemberActions {
  suspend: () => void
  restore: () => void
  signOut: () => void
  downloadData: () => void
  remove: () => void
  resendInvitation: () => void
  grantTag: (tag: string, expiresAt: string | null) => void
  revokeTag: (grant: MemberTagGrant) => void
  disconnectApp: (app: MemberConnectedApp) => void
}

export function MemberDetailPanel({
  detail,
  canManage,
  mailAvailable,
  inviteBlocked,
  busy,
  actions,
}: {
  detail: MemberDetail
  canManage: boolean
  /** Whether the site can email a link right now; an invitation needs it. */
  mailAvailable: boolean
  /** Why an invitation cannot be made right now (no invitation page, no public address), if it cannot. */
  inviteBlocked: string | undefined
  busy: boolean
  actions: MemberActions
}) {
  const t = useT()
  const format = useFormat()
  const [addingTag, setAddingTag] = useState(false)
  const { member } = detail
  const blocked = canManage ? undefined : t('users.memberDetail.noPermission')
  const profileEntries = Object.entries(detail.profile).filter(([key, value]) => key !== 'name' && value !== '' && value !== false)

  return (
    <>
      {member.status === 'pending' && (
        <Alert tone="warning" role="status">
          {t('users.memberDetail.pendingNotice')}
        </Alert>
      )}
      {member.status === 'suspended' && (
        <Alert tone="danger" role="status">
          {t('users.memberDetail.suspendedNotice')}
        </Alert>
      )}

      {member.status === 'pending' && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={actions.resendInvitation}
          disabled={busy || inviteBlocked !== undefined}
          tooltip={inviteBlocked
            ?? (mailAvailable ? undefined : t('users.memberDetail.noMailTooltip'))}
        >
          {mailAvailable
            ? t('users.invite.sendInvitationLink')
            : t('users.invite.createAnInvitationLink')}
        </Button>
      )}

      <section className={directory.section} aria-label={t('users.memberDetail.tagsTitle')}>
        <div className={styles.sectionHeading}>
          <h4>{t('users.memberDetail.tagsTitle')}</h4>
          {canManage && <Button variant="secondary" size="xs" aria-expanded={addingTag} onClick={() => setAddingTag(!addingTag)}>
            {addingTag ? t('common.cancel') : t('users.memberDetail.addTag')}
          </Button>}
        </div>
        {detail.grants.length === 0 ? (
          <p className={styles.plain}>{t('users.memberDetail.noTags')}</p>
        ) : (
          <ul className={styles.grants}>
            {detail.grants.map((grant) => (
              <li key={`${grant.tag}:${grant.source}`} className={styles.grant}>
                <span className={styles.grantMain}>
                  <code>{grant.tag}</code>
                  <span className={styles.grantMeta} data-expired={grant.expired}>
                    {tagSourceLabel(grant.source)}
                    {grant.expiresAt
                      ? grant.expired
                        ? t('users.memberDetail.grantEnded', { date: formatDate(grant.expiresAt) })
                        : t('users.memberDetail.grantUntil', { date: formatDate(grant.expiresAt) })
                      : ''}
                  </span>
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => actions.revokeTag(grant)}
                  disabled={busy || !canManage}
                  tooltip={blocked}
                  aria-label={t('users.memberDetail.removeTagAria', {
                    tag: grant.tag,
                    source: tagSourceLabel(grant.source),
                  })}
                >
                  {t('common.remove')}
                </Button>
              </li>
            ))}
          </ul>
        )}
        {canManage && addingTag && <AddTagForm busy={busy} onAdd={actions.grantTag} />}
      </section>

      <section className={directory.section} aria-label={t('users.memberDetail.accountTitle')}>
        <h4>{t('users.memberDetail.accountTitle')}</h4>
        <dl className={directory.facts}>
          <div>
            <dt>{t('users.memberDetail.joined')}</dt>
            <dd>{formatDateTime(member.createdAt)}</dd>
          </div>
          <div>
            <dt>{t('users.memberDetail.lastSignedIn')}</dt>
            <dd>
              {member.lastLoginAt
                ? formatDateTime(member.lastLoginAt)
                : t('users.format.never')}
            </dd>
          </div>
          <div>
            <dt>{t('users.fields.emailAddress')}</dt>
            <dd>
              {detail.emailVerified
                ? t('users.memberDetail.confirmed')
                : t('users.memberDetail.notConfirmedYet')}
            </dd>
          </div>
          {profileEntries.map(([key, value]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd className={ld.selectable}>
                {value === true ? t('users.shared.yes') : String(value)}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className={styles.disclosures}>
        <DetailSection title={t('users.memberDetail.signedInOn')} count={detail.sessions.length}>
          {detail.sessions.length === 0 ? (
            <p className={styles.plain}>{t('users.memberDetail.notSignedIn')}</p>
          ) : (
            <ul className={styles.timeline}>
              {detail.sessions.map((session, index) => (
                <li key={`${session.createdAt}-${index}`}>
                  <span>{deviceLabel(session.userAgent, t)}{session.ipAddress ? ` · ${session.ipAddress}` : ''}</span>
                  <time dateTime={session.lastSeenAt} title={formatDateTime(session.lastSeenAt)}>
                    {t('users.memberDetail.activeAt', {
                      value: formatAgo(Date.parse(session.lastSeenAt), t, format),
                    })}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </DetailSection>

        <DetailSection title={t('users.memberDetail.connectedApps')} count={detail.connectedApps.length}>
          {detail.connectedApps.length === 0 ? (
            <p className={styles.plain}>{t('users.memberDetail.noConnectedApps')}</p>
          ) : (
            <ul className={styles.grants}>
              {detail.connectedApps.map((app) => (
                <li key={app.id} className={styles.grant}>
                  <span className={styles.grantMain}>
                    <span className={styles.appName}>{app.name}</span>
                    <span className={styles.grantMeta}>
                      {app.device && `${app.device} · `}
                      {t('users.memberDetail.connectedOn', { date: formatDate(app.connectedAt) })}
                      {' · '}
                      {app.lastUsedAt
                        ? t('users.memberDetail.lastUsedOn', { date: formatDate(app.lastUsedAt) })
                        : t('users.memberDetail.notUsedYet')}
                    </span>
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => actions.disconnectApp(app)}
                    disabled={busy || !canManage}
                    tooltip={blocked}
                    aria-label={t('users.memberDetail.disconnectAppAria', { name: app.name })}
                  >
                    {t('users.memberDetail.disconnect')}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </DetailSection>

        <DetailSection title={t('users.memberDetail.activityTitle')} count={detail.events.length}>
          {detail.events.length === 0 ? (
            <p className={styles.plain}>{t('users.memberDetail.nothingYet')}</p>
          ) : (
            <ul className={styles.timeline}>
              {detail.events.map((event, index) => (
                <li key={`${event.createdAt}-${index}`}>
                  <span>{eventLabel(event.kind)}</span>
                  <time dateTime={event.createdAt} title={formatDateTime(event.createdAt)}>
                    {formatAgo(Date.parse(event.createdAt), t, format)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </DetailSection>
      </div>
      {canManage && (
        <div className={directory.actions} role="group" aria-label={t('users.memberDetail.memberActionsLabel')}>
          <Button variant="secondary" size="md" disabled={busy} onClick={actions.downloadData}>
            {t('users.memberDetail.downloadData')}
          </Button>
          <Button variant="secondary" size="md" disabled={busy || detail.sessions.length === 0}
            tooltip={detail.sessions.length === 0 ? t('users.memberDetail.notSignedInAnywhere') : undefined} onClick={actions.signOut}>
            {t('users.memberDetail.signOutEverywhere')}
          </Button>
          {member.status === 'suspended' ? (
            <Button variant="ghost" size="md" disabled={busy} onClick={actions.restore}>
              {t('users.memberDetail.restoreAccess')}
            </Button>
          ) : (
            <Button variant="ghost" size="md" disabled={busy} onClick={actions.suspend}>
              {t('users.members.suspend')}
            </Button>
          )}
          <Button variant="ghost" size="md" tone="danger" disabled={busy} onClick={actions.remove}>
            <TrashSolidIcon size={14} aria-hidden="true" /> {t('users.members.deleteMember')}
          </Button>
        </div>
      )}
    </>
  )
}

function DetailSection({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <section className={directory.section} aria-label={title}>
      <Button variant="ghost" align="between" className={styles.disclosure} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {title}
        <span>{count}{open ? <ChevronDownIcon size={14} /> : <ChevronRightIcon size={14} />}</span>
      </Button>
      <div id={id} hidden={!open}>{children}</div>
    </section>
  )
}

/** A short name for a browser from its user agent; the raw string is rarely readable. */
function deviceLabel(userAgent: string | null, t: ReturnType<typeof useT>): string {
  if (!userAgent) return t('common.unknownDevice')
  const browser = /Edg\//.test(userAgent) ? 'Edge'
    : /Firefox\//.test(userAgent) ? 'Firefox'
    : /Chrome\//.test(userAgent) ? 'Chrome'
    : /Safari\//.test(userAgent) ? 'Safari'
    : t('users.memberDetail.browser')
  const system = /iPhone|iPad/.test(userAgent) ? 'iOS'
    : /Android/.test(userAgent) ? 'Android'
    : /Mac OS X/.test(userAgent) ? 'macOS'
    : /Windows/.test(userAgent) ? 'Windows'
    : /Linux/.test(userAgent) ? 'Linux'
    : ''
  return system ? t('users.memberDetail.deviceOn', { browser, system }) : browser
}

function AddTagForm({ busy, onAdd }: { busy: boolean; onAdd: (tag: string, expiresAt: string | null) => void }) {
  const t = useT()
  const [tag, setTag] = useState('')
  const [until, setUntil] = useState('')
  const tagId = useId()
  const untilId = useId()
  const normalized = tag.trim().toLowerCase().replace(/\s+/g, '-')
  const tagOk = isGrantableMemberTag(normalized)
  const today = new Date().toISOString().slice(0, 10)
  const untilOk = until === '' || until > today

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!tagOk || !untilOk || busy) return
    // A date means "through the end of that day", in the administrator's own time zone.
    onAdd(normalized, until === '' ? null : new Date(`${until}T23:59:59`).toISOString())
    setTag('')
    setUntil('')
  }

  return (
    <form className={styles.addTag} onSubmit={handleSubmit}>
      <label htmlFor={tagId}>
        {t('users.memberDetail.addTagLabel')}
        <Input
          id={tagId}
          fieldSize="sm"
          value={tag}
          onChange={(event) => setTag(event.target.value)}
          placeholder={t('users.memberDetail.tagPlaceholder')}
          invalid={tag !== '' && !tagOk}
          autoCapitalize="none"
          spellCheck={false}
        />
      </label>
      <label htmlFor={untilId}>
        {t('users.memberDetail.untilOptional')}
        <Input
          id={untilId}
          type="date"
          fieldSize="sm"
          value={until}
          min={today}
          invalid={!untilOk}
          onChange={(event) => setUntil(event.target.value)}
        />
      </label>
      <Button type="submit" variant="secondary" size="sm" disabled={!tagOk || !untilOk} busy={busy}>
        {t('common.add')}
      </Button>
    </form>
  )
}
