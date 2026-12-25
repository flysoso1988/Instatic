/**
 * Site members: the people with an account on the published site. They are
 * not admin users (the tab next door): they sign in on the site itself, and
 * what they may open there is decided by their tags.
 *
 * The list is on the left with search and filters above it; the selected
 * member's details and actions are on the right.
 */
import { useState } from 'react'
import { useT, useFormat, t as translateNow, type TranslationKey } from '@admin/i18n'
import { useDebouncedValue } from '@admin/lib/useDebouncedValue'
import { useDirectoryPage } from '../hooks/useDirectoryPage'
import { useAsyncResource } from '@admin/lib/useAsyncResource'
import { AccountDirectory } from '../components/AccountDirectory'
import directory from '@admin/shared/Directory/Directory.module.css'
import { useConfirmAction, useConfirmDelete } from '@admin/shared/dialogs/ConfirmDeleteDialog'
import { StepUpCancelledMessage, useStepUp } from '@admin/shared/StepUp'
import { memberDataFilename, memberPageIsLive } from '@core/members'
import type {
  MemberAdminStatus,
  MemberDetail,
  MemberListItem,
  MemberSettings,
  MemberSignupMode,
  MemberTagGrant,
} from '@core/members'
import {
  deleteCmsMember,
  disconnectCmsMemberApp,
  downloadCmsMemberData,
  getCmsMember,
  getCmsMemberSettings,
  grantCmsMemberTag,
  inviteCmsMember,
  listCmsMembers,
  revokeCmsMemberTag,
  saveCmsMemberSettings,
  signOutCmsMember,
  suspendCmsMember,
  unsuspendCmsMember,
  type CmsMemberListQuery,
} from '@core/persistence'
import { getErrorMessage } from '@core/utils/errorMessage'
import { Button } from '@ui/components/Button'
import { EmptyState } from '@ui/components/EmptyState'
import { SegmentedControl } from '@ui/components/SegmentedControl'
import { SearchBar } from '@ui/components/SearchBar'
import { Select } from '@ui/components/Select'
import { TagPill } from '@ui/components/TagPill'
import { pushToast } from '@ui/components/Toast'
import { PlugSolidIcon } from 'pixel-art-icons/icons/plug-solid'
import { PlusIcon } from 'pixel-art-icons/icons/plus'
import { Settings2SolidIcon } from 'pixel-art-icons/icons/settings-2-solid'
import { forgetMemberProfileFields } from '@admin/shared/DataBindingPicker/cache'
import { InvitationLinkDialog } from '../components/InvitationLinkDialog'
import { InviteMemberDialog } from '../members/InviteMemberDialog'
import { MemberAppsDialog } from '../members/MemberAppsDialog'
import { MemberDetailPanel, type MemberActions } from '../members/MemberDetailPanel'
import { MemberSettingsDialog } from '../members/MemberSettingsDialog'
import memberStyles from '../members/Members.module.css'
import styles from '../UsersPage.module.css'
import { UsersSolidIcon } from 'pixel-art-icons/icons/users-solid'
import { saveFile } from '@admin/lib/saveFile'

type StatusFilter = 'all' | MemberAdminStatus

const ALL_TAGS = ''
const SEARCH_DELAY_MS = 250

const SIGNUP_SUMMARY_KEYS: Record<MemberSignupMode, TranslationKey> = {
  open: 'users.members.signupSummary.open',
  invite: 'users.members.signupSummary.invite',
  closed: 'users.members.signupSummary.closed',
}

function isStepUpCancelled(err: unknown): boolean {
  return err instanceof Error && err.message === StepUpCancelledMessage
}

export function MembersTab({ canManage }: { canManage: boolean }) {
  const t = useT()
  const format = useFormat()
  const { runStepUp } = useStepUp()
  const confirmDelete = useConfirmDelete()
  const confirmAction = useConfirmAction()

  const [status, setStatus] = useState<StatusFilter>('all')
  const [tag, setTag] = useState(ALL_TAGS)
  const [searchInput, setSearchInput] = useState('')
  const search = useDebouncedValue(searchInput.trim(), SEARCH_DELAY_MS)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [dialog, setDialog] = useState<'invite' | 'settings' | 'apps' | null>(null)
  // A link the admin asked for, shown once so they can pass it on.
  const [invitationLink, setInvitationLink] = useState<{ email: string; link: string } | null>(null)
  // A change to the selected member answers with the member as it now stands.
  const [changed, setChanged] = useState<MemberDetail | null>(null)

  const query: CmsMemberListQuery = {
    search,
    status: status === 'all' ? null : status,
    tag: tag === ALL_TAGS ? null : tag,
  }
  const list = useDirectoryPage(JSON.stringify(query),
    (offset, signal) => listCmsMembers({ ...query, offset }, signal), t('users.members.errors.loadFailed'))
  const settings = useAsyncResource((signal) => getCmsMemberSettings(signal), [], {
    fallbackError: t('users.members.errors.loadSettingsFailed'),
  })

  const members = list.data?.members ?? []
  const selected = members.find((member) => member.id === selectedId) ?? null
  const filtered = status !== 'all' || tag !== ALL_TAGS || search.trim() !== ''

  const detailResource = useAsyncResource(
    (signal) => (selected ? getCmsMember(selected.id, signal) : Promise.resolve(null)),
    [selected?.id ?? ''],
    { fallbackError: t('users.members.errors.loadMemberFailed') },
  )
  const detail =
    changed && changed.member.id === selected?.id
      ? changed
      : detailResource.data?.member.id === selected?.id
        ? detailResource.data
        : null

  const mailAvailable = settings.data?.mailAvailable ?? false
  // Without outgoing email an invitation is still possible as a link to pass
  // on; only a site that does not know its own address cannot make one.
  const linkAvailable = settings.data?.linkAvailable ?? false
  const inviteBlocked = !canManage
    ? t('users.members.inviteBlockedRole')
    : !settings.data || !memberPageIsLive('invite', settings.data.settings.pages, settings.data.pageOptions)
      ? t('users.members.inviteBlockedPage')
      : !linkAvailable
        ? t('users.members.inviteBlockedOrigin')
        : undefined

  function clearFilters() {
    setStatus('all')
    setTag(ALL_TAGS)
    setSearchInput('')
  }

  // A download changes nothing on screen: no busy state, list refresh or collapse.
  async function downloadData(memberId: string): Promise<void> {
    try {
      saveFile(await downloadCmsMemberData(memberId), memberDataFilename(memberId))
    } catch (err) {
      console.error("[MembersTab] The member's data could not be downloaded:", err)
      pushToast({
        kind: 'error',
        title: translateNow('users.members.errors.downloadFailed'),
        body: getErrorMessage(err, translateNow('users.members.errors.unknown')),
      })
    }
  }

  /** Run one change, report a failure, and refresh the list so counts and rows follow. */
  async function run(change: () => Promise<MemberDetail | void>, failure: string, done?: string): Promise<boolean> {
    setBusy(true)
    try {
      const result = await change()
      setChanged(result ?? null)
      list.refresh()
      if (done) pushToast({ kind: 'success', title: done })
      return true
    } catch (err) {
      if (isStepUpCancelled(err)) return false
      console.error(`[MembersTab] ${failure}:`, err)
      pushToast({
        kind: 'error',
        title: failure,
        body: getErrorMessage(err, translateNow('users.members.errors.unknown')),
      })
      return false
    } finally {
      setBusy(false)
    }
  }

  async function invite(email: string, tags: string[], delivery: 'email' | 'link') {
    let created: { email: string; link: string } | null = null
    const ok = await run(async () => {
      // Handing the link to the admin asks for the password again.
      const result = delivery === 'link'
        ? await runStepUp(() => inviteCmsMember(email, tags, delivery))
        : await inviteCmsMember(email, tags, delivery)
      if (result.outcome !== 'resent') list.goTo(0)
      setSelectedId(result.member.id)
      if (result.link) {
        created = { email: result.member.email, link: result.link }
        return
      }
      pushToast({
        kind: 'success',
        title: translateNow(result.outcome === 'resent'
          ? 'users.members.invitationResent'
          : 'users.members.invitationSent'),
        body: translateNow('users.invite.sentTo', { email: result.member.email }),
      })
    }, delivery === 'link'
      ? translateNow('users.members.inviteLinkFailed')
      : translateNow('users.members.inviteFailed'))
    if (!ok) return
    setDialog(null)
    setInvitationLink(created)
  }

  async function saveSettings(next: MemberSettings) {
    const ok = await run(async () => {
      await runStepUp(() => saveCmsMemberSettings(next))
      forgetMemberProfileFields()
      settings.refresh()
    }, translateNow('users.members.settingsSaveFailed'), translateNow('users.members.settingsSaved'))
    if (ok) setDialog(null)
  }

  function actionsFor(member: MemberListItem): MemberActions {
    const who = member.name || member.email
    return {
      suspend: () =>
        confirmAction({
          title: t('users.members.suspendTitle', { who }),
          description: t('users.members.suspendDescription'),
          confirmLabel: t('users.members.suspend'),
          commit: () =>
            void run(
              () => suspendCmsMember(member.id),
              translateNow('users.members.errors.suspendFailed'),
              translateNow('users.members.suspendedToast', { who }),
            ),
        }),
      restore: () =>
        void run(
          () => unsuspendCmsMember(member.id),
          translateNow('users.members.errors.restoreFailed'),
          translateNow('users.members.restoredToast', { who }),
        ),
      signOut: () =>
        void run(
          () => signOutCmsMember(member.id),
          translateNow('users.members.errors.signOutFailed'),
          translateNow('users.members.signedOutToast', { who }),
        ),
      downloadData: () => void downloadData(member.id),
      remove: () =>
        confirmDelete({
          title: t('users.members.deleteTitle', { who }),
          description: t('users.members.deleteDescription'),
          confirmLabel: t('users.members.deleteMember'),
          alwaysConfirm: true,
          commit: () =>
            void run(async () => {
              await runStepUp(() => deleteCmsMember(member.id))
              setSelectedId(null)
            }, translateNow('users.members.errors.deleteFailed'), translateNow('users.members.deletedToast', { who })),
        }),
      resendInvitation: () => void invite(member.email, [], mailAvailable ? 'email' : 'link'),
      grantTag: (name, expiresAt) =>
        void run(
          () => grantCmsMemberTag(member.id, name, expiresAt),
          translateNow('users.members.errors.addTagFailed'),
        ),
      revokeTag: (grant: MemberTagGrant) =>
        void run(
          () => revokeCmsMemberTag(member.id, grant.tag, grant.source),
          translateNow('users.members.errors.removeTagFailed'),
        ),
      disconnectApp: (app) =>
        void run(
          () => disconnectCmsMemberApp(member.id, app.id),
          translateNow('users.members.errors.disconnectAppFailed'),
          translateNow('users.members.disconnectedAppToast', { who, app: app.name }),
        ),
    }
  }

  const counts = list.data?.counts

  return (
    <section className={styles.section} aria-labelledby="members-title">
      <div className={styles.sectionHeader}>
        <h1 id="members-title">{t('users.tabs.members')}</h1>
        <div className={memberStyles.headerActions}>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setDialog('settings')}
            disabled={!settings.data}
          >
            <Settings2SolidIcon size={12} aria-hidden="true" />
            {t('users.members.settingsButton')}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setDialog('apps')}
            disabled={!settings.data}
          >
            <PlugSolidIcon size={12} aria-hidden="true" />
            {t('users.members.appsButton')}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => setDialog('invite')}
            disabled={inviteBlocked !== undefined}
            tooltip={inviteBlocked}
          >
            <PlusIcon size={12} aria-hidden="true" />
            {t('users.members.inviteButton')}
          </Button>
        </div>
      </div>

      {(list.error || settings.error) && <p className={styles.error} role="alert">{list.error ?? settings.error}</p>}

      {settings.data && (
        <p className={memberStyles.signupNotice}>
          {settings.data.settings.signupMode === 'open' && !memberPageIsLive('verify', settings.data.settings.pages, settings.data.pageOptions)
            ? t('users.members.signupBlockedNotice')
            : t(SIGNUP_SUMMARY_KEYS[settings.data.settings.signupMode])}
          <Button type="button" variant="ghost" size="xs" onClick={() => setDialog('settings')}>
            {canManage ? t('users.members.change') : t('users.members.viewSettings')}
          </Button>
        </p>
      )}

      <AccountDirectory
        kind="Member"
        accounts={members.map((member) => ({
          ...member,
          access: member.tags.length ? <>
            {member.tags.slice(0, 2).map((name) => <TagPill key={name} label={name} size="xs" muted />)}
            {member.tags.length > 2 && <span>+{member.tags.length - 2}</span>}
          </> : '—',
        }))}
        selectedId={selectedId}
        onSelect={(id) => { setSelectedId(id); setChanged(null) }}
        loading={list.loading && !list.data}
        toolbar={<>
          <SearchBar
            className={directory.search}
            value={searchInput}
            onValueChange={setSearchInput}
            onClear={() => setSearchInput('')}
            placeholder={t('users.searchPlaceholder')}
            aria-label={t('users.searchPlaceholder')}
          />
          {counts && <SegmentedControl<StatusFilter>
            size="sm"
            value={status}
            options={[
              {
                value: 'all',
                label: t('users.members.filter.all', { count: format.number(counts.all) }),
              },
              {
                value: 'active',
                label: t('users.members.filter.active', { count: format.number(counts.active) }),
              },
              {
                value: 'pending',
                label: t('users.members.filter.pending', { count: format.number(counts.pending) }),
              },
              {
                value: 'suspended',
                label: t('users.members.filter.suspended', { count: format.number(counts.suspended) }),
              },
            ]}
            onChange={setStatus}
            aria-label={t('users.members.filter.statusLabel')}
          />}
          {list.data && list.data.tags.length > 0 && (
            <div className={memberStyles.filterSelect}>
              <Select
                aria-label={t('users.members.filter.tagLabel')}
                fieldSize="sm"
                value={tag}
                options={[
                  { value: ALL_TAGS, label: t('users.members.filter.allTags') },
                  ...list.data.tags.map((entry) => ({
                    value: entry.tag,
                    label: `${entry.tag} (${format.number(entry.count)})`,
                    textValue: entry.tag,
                  })),
                ]}
                onChange={(event) => setTag(event.currentTarget.value)}
              />
            </div>
          )}
          {filtered && members.length > 0 && (
            <Button variant="ghost" size="xs" onClick={clearFilters}>
              {t('users.members.clearFilters')}
            </Button>
          )}
        </>}
        empty={list.data && (
          <EmptyState
            variant="centered"
            icon={<UsersSolidIcon size={28} />}
            title={filtered
              ? t('users.members.emptyFilteredTitle')
              : t('users.members.emptyTitle')}
            description={
              filtered
                ? t('users.members.emptyFilteredDescription')
                : t('users.members.emptyDescription')
            }
            action={
              filtered ? (
                <Button type="button" variant="secondary" size="sm" onClick={clearFilters}>
                  {t('users.members.clearFilters')}
                </Button>
              ) : undefined
            }
          />
        )}
        pagination={list.pagination}
      >
        {selected && detail ? <MemberDetailPanel
          key={selected.id}
          detail={detail}
          canManage={canManage}
          mailAvailable={mailAvailable}
          inviteBlocked={inviteBlocked}
          busy={busy}
          actions={actionsFor(selected)}
        /> : (
          <p className={memberStyles.plain} role="status">
            {detailResource.error ?? t('users.members.loadingDetails')}
          </p>
        )}
      </AccountDirectory>

      {dialog === 'invite' && (
        <InviteMemberDialog
          busy={busy}
          mailAvailable={mailAvailable}
          onClose={() => setDialog(null)}
          onInvite={(email, tags, delivery) => void invite(email, tags, delivery)}
        />
      )}
      {invitationLink && (
        <InvitationLinkDialog email={invitationLink.email} link={invitationLink.link} onClose={() => setInvitationLink(null)} />
      )}
      {dialog === 'settings' && settings.data && (
        <MemberSettingsDialog
          settings={settings.data.settings}
          pageOptions={settings.data.pageOptions}
          canEdit={canManage}
          busy={busy}
          onClose={() => setDialog(null)}
          onSave={(next) => void saveSettings(next)}
        />
      )}
      {dialog === 'apps' && settings.data && (
        <MemberAppsDialog
          canManage={canManage}
          approvalPageLive={memberPageIsLive('appSignIn', settings.data.settings.pages, settings.data.pageOptions) || memberPageIsLive('appPair', settings.data.settings.pages, settings.data.pageOptions)}
          onClose={() => setDialog(null)}
        />
      )}
    </section>
  )
}
