/**
 * Users → Users tab.
 *
 * Lists every CMS user with their role, status and last-login time. The
 * inspector exposes Edit / Reset password / Suspend (or
 * Activate) / Delete. The owner row has no actions — owner accounts are
 * permanent and immutable from the admin UI.
 *
 * Every mutation goes through `runStepUp` so the server-side step-up auth
 * gate gets a chance to re-prompt for the admin's password if the session
 * has no fresh window. Cancelling the step-up dialog resolves silently
 * (we match on `StepUpCancelledMessage`).
 */
import { useId, useState, type FormEvent } from 'react'
import { useT, useFormat, t as translateNow } from '@admin/i18n'
import { Button } from '@ui/components/Button'
import { SearchBar } from '@ui/components/SearchBar'
import { useDebouncedValue } from '@admin/lib/useDebouncedValue'
import { useDirectoryPage } from '../hooks/useDirectoryPage'
import { AccountDirectory } from '../components/AccountDirectory'
import directory from '@admin/shared/Directory/Directory.module.css'
import { TrashSolidIcon } from 'pixel-art-icons/icons/trash-solid'
import { EditSolidIcon } from 'pixel-art-icons/icons/edit-solid'
import { PlusIcon } from 'pixel-art-icons/icons/plus'
import {
  listCmsUsers,
  inviteCmsUser,
  createCmsUser,
  deleteCmsUser,
  updateCmsUser,
  type CmsCurrentUser,
} from '@core/persistence'
import { StepUpCancelledMessage, useStepUp } from '@admin/shared/StepUp'
import { UserAvatar } from '@admin/shared/UserAvatar'
import { Badge } from '../components/Badge'
import { useConfirmDelete } from '@admin/shared/dialogs/ConfirmDeleteDialog'
import { UserDialog } from '../components/UserDialog'
import { userDisplayLabel } from '@core/users/displayName'
import { isOwnerUser } from '../utils/format'
import {
  emptyUserForm,
  type UserDialogMode,
  type UserFormState,
} from '../types'
import type { UsersPageData } from '../hooks/useUsersPageData'
import styles from '../UsersPage.module.css'
import { getErrorMessage } from '@core/utils/errorMessage'
import { EmptyState } from '@ui/components/EmptyState'
import { UsersSolidIcon } from 'pixel-art-icons/icons/users-solid'

import { InvitationLinkDialog } from '../components/InvitationLinkDialog'
import { InviteAccountDialog } from '../components/InviteAccountDialog'
import { Select } from '@ui/components/Select'
import { pushToast } from '@ui/components/Toast'
import { useCurrentAdminUser } from '@admin/sessionContext'
import dialogStyles from '@admin/shared/dialogs/SiteCreateDialog/SiteCreateDialog.module.css'

interface UsersTabProps {
  data: UsersPageData
  canManageUsers: boolean
  inviting: boolean
  onOpenInvite: () => void
  onCloseInvite: () => void
}

const STATUS_OPTIONS = [
  { value: 'active', labelKey: 'users.status.active' },
  { value: 'suspended', labelKey: 'users.status.suspended' },
] as const

async function saveUser(
  dialogMode: UserDialogMode,
  editingUserId: string | null,
  userForm: UserFormState,
  runStepUp: <T>(action: () => Promise<T>) => Promise<T>,
  closeDialog: () => void,
  refresh: () => void,
  setBusy: (busy: boolean) => void,
  setError: (error: string | null) => void,
): Promise<void> {
  setBusy(true)
  setError(null)
  try {
    if (dialogMode === 'reset') {
      if (!editingUserId) throw new Error(translateNow('users.usersTab.errors.noUserSelected'))
      await runStepUp(() => updateCmsUser(editingUserId, { password: userForm.password }))
    } else if (dialogMode === 'edit') {
      if (!editingUserId) throw new Error(translateNow('users.usersTab.errors.noUserSelected'))
      await runStepUp(() => updateCmsUser(editingUserId, {
        email: userForm.email,
        displayName: userForm.displayName,
        roleId: userForm.roleId,
        status: userForm.status,
        ...(userForm.password ? { password: userForm.password } : {}),
      }))
    } else {
      await runStepUp(() => createCmsUser({
        email: userForm.email,
        displayName: userForm.displayName,
        password: userForm.password,
        roleId: userForm.roleId,
      }))
    }
    closeDialog()
    void refresh()
  } catch (err) {
    if (err instanceof Error && err.message === StepUpCancelledMessage) return
    setError(getErrorMessage(err, translateNow('users.usersTab.errors.saveUser')))
  } finally {
    setBusy(false)
  }
}

async function toggleUserStatus(
  userId: string,
  currentStatus: string,
  runStepUp: <T>(action: () => Promise<T>) => Promise<T>,
  refresh: () => void,
  setBusy: (busy: boolean) => void,
  setError: (error: string | null) => void,
): Promise<void> {
  setBusy(true)
  setError(null)
  try {
    await runStepUp(() => updateCmsUser(userId, {
      status: currentStatus === 'active' ? 'suspended' : 'active',
    }))
    void refresh()
  } catch (err) {
    if (err instanceof Error && err.message === StepUpCancelledMessage) return
    setError(getErrorMessage(err, translateNow('users.usersTab.errors.updateUser')))
  } finally {
    setBusy(false)
  }
}

async function deleteUser(
  userId: string,
  runStepUp: <T>(action: () => Promise<T>) => Promise<T>,
  refresh: () => void,
  setBusy: (busy: boolean) => void,
  setError: (error: string | null) => void,
): Promise<void> {
  setBusy(true)
  setError(null)
  try {
    await runStepUp(() => deleteCmsUser(userId))
    void refresh()
  } catch (err) {
    if (err instanceof Error && err.message === StepUpCancelledMessage) return
    setError(getErrorMessage(err, translateNow('users.usersTab.errors.deleteUser')))
  } finally {
    setBusy(false)
  }
}

export function UsersTab({ data, canManageUsers, inviting, onOpenInvite, onCloseInvite }: UsersTabProps) {
  const t = useT()
  const format = useFormat()
  const { roles, defaultAssignableRoleId, setError, error } = data
  const { runStepUp } = useStepUp()
  const confirmDelete = useConfirmDelete()
  const [busy, setBusy] = useState(false)
  const [userForm, setUserForm] = useState<UserFormState>(() => ({
    ...emptyUserForm,
    roleId: defaultAssignableRoleId,
  }))
  const [dialogMode, setDialogMode] = useState<UserDialogMode | null>(null)
  const [editingUserId, setEditingUserId] = useState<string | null>(null)

  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState('')
  const [invitationLink, setInvitationLink] = useState<{ email: string; link: string } | null>(null)
  const roleFieldId = useId()
  const currentUser = useCurrentAdminUser()
  const inviteRoles = roles.filter((role) => role.id !== 'owner' &&
    (!currentUser || role.capabilities.every((cap) => currentUser.capabilities.includes(cap))))
  const roleId = inviteRole || (inviteRoles.length === 1 ? inviteRoles[0].id : '')

  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const query = useDebouncedValue(search.trim(), 250)
  const list = useDirectoryPage(
    query,
    (offset, signal) => listCmsUsers({ offset, search: query, signal }),
    t('users.errors.loadUsers'),
  )
  const users = list.data?.users ?? []
  const selected = users.find((user) => user.id === selectedId)
  const invitations = list.data?.invitations
  // Only a site that does not know its own address cannot make a link at all.
  const inviteBlocked = !invitations
    ? t('users.usersTab.loading')
    : !invitations.link
      ? t('users.usersTab.inviteBlockedOrigin')
      : undefined
  const canReinviteSelected = inviteRoles.some((role) => role.id === selected?.role.id)
  const accounts = users.map((user) => ({
    id: user.id,
    name: userDisplayLabel(user),
    email: user.email,
    avatar: <UserAvatar className={directory.avatar} user={user} size={32} alt={null} />,
    access: <Badge label={user.role.name} muted />,
    status: user.invitationPending ? 'pending' as const : user.status,
    lastLogin: user.lastLoginAt
      ? format.date(user.lastLoginAt, { dateStyle: 'medium' })
      : t('users.format.never'),
  }))

  const assignableRoleOptions = roles
    .filter((role) => role.id !== 'owner')
    .map((role) => ({ value: role.id, label: role.name, textValue: role.name }))
  const statusOptions = STATUS_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
    textValue: t(option.labelKey),
  }))

  function closeDialog() {
    setDialogMode(null)
    setEditingUserId(null)
    setUserForm({ ...emptyUserForm, roleId: defaultAssignableRoleId })
  }

  function openCreate() {
    if (!canManageUsers) return
    setEditingUserId(null)
    setUserForm({ ...emptyUserForm, roleId: defaultAssignableRoleId })
    setDialogMode('create')
    setError(null)
  }

  function openInvite(email = '', role = '') {
    setInviteRole(role)
    setInviteEmail(email)
    onOpenInvite()
  }

  function closeInvite() {
    setInviteEmail('')
    setInviteRole('')
    onCloseInvite()
  }

  async function invite(email: string, delivery: 'email' | 'link') {
    setBusy(true)
    try {
      const result = await runStepUp(() => inviteCmsUser({ email, roleId, delivery }))
      closeInvite()
      list.refresh()
      if ('link' in result) setInvitationLink({ email, link: result.link })
      else {
        pushToast({
          kind: 'success',
          title: translateNow('users.usersTab.toast.invitationQueued'),
          body: translateNow('users.invite.sentTo', { email }),
        })
      }
    } catch (err) {
      if (err instanceof Error && err.message === StepUpCancelledMessage) return
      pushToast({
        kind: 'error',
        title: translateNow('users.usersTab.errors.inviteFailed'),
        body: getErrorMessage(err, translateNow('users.usersTab.errors.unknownInvitation')),
      })
    } finally {
      setBusy(false)
    }
  }

  function openEdit(user: CmsCurrentUser) {
    if (!canManageUsers || isOwnerUser(user)) return
    setEditingUserId(user.id)
    setUserForm({
      email: user.email,
      displayName: user.displayName,
      password: '',
      roleId: user.role.id === 'owner' ? defaultAssignableRoleId : user.role.id,
      status: user.status,
    })
    setDialogMode('edit')
    setError(null)
  }

  function openResetPassword(user: CmsCurrentUser) {
    if (!canManageUsers || isOwnerUser(user)) return
    setEditingUserId(user.id)
    setUserForm({
      email: user.email,
      displayName: user.displayName,
      password: '',
      roleId: user.role.id === 'owner' ? defaultAssignableRoleId : user.role.id,
      status: user.status,
    })
    setDialogMode('reset')
    setError(null)
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canManageUsers || !dialogMode) return
    if ((dialogMode === 'create' || dialogMode === 'reset' || userForm.password) && userForm.password.length < 12) {
      setError(translateNow('users.usersTab.errors.passwordTooShort'))
      return
    }
    await saveUser(dialogMode, editingUserId, userForm, runStepUp, closeDialog, list.refresh, setBusy, setError)
  }

  async function toggleStatus(user: CmsCurrentUser) {
    if (!canManageUsers || isOwnerUser(user)) return
    await toggleUserStatus(user.id, user.status, runStepUp, list.refresh, setBusy, setError)
  }

  function remove(user: CmsCurrentUser) {
    if (!canManageUsers || isOwnerUser(user)) return
    confirmDelete({
      title: t('users.usersTab.confirmDeleteTitle', { name: userDisplayLabel(user) }),
      description: t('users.usersTab.confirmDeleteDescription'),
      confirmLabel: t('users.usersTab.deleteUser'),
      alwaysConfirm: true,
      commit: () => void deleteUser(user.id, runStepUp, list.refresh, setBusy, setError),
    })
  }

  return (
    <section className={styles.section} aria-labelledby="all-users-title">
      <div className={styles.sectionHeader}>
        <h1 id="all-users-title">{t('users.tabs.users')}</h1>
        {canManageUsers && (
          <div className={styles.groupActions}>
            <Button type="button" variant="secondary" size="md" disabled={inviteBlocked !== undefined}
              tooltip={invitations ? inviteBlocked : undefined} onClick={() => openInvite()}>
              {t('users.usersTab.inviteUser')}
            </Button>
            <Button type="button" variant="primary" size="md" onClick={openCreate}>
              <PlusIcon size={14} aria-hidden="true" />
              <span>{t('users.userDialog.titleCreate')}</span>
            </Button>
          </div>
        )}
      </div>
      {list.error && <p className={styles.error} role="alert">{list.error}</p>}
      <AccountDirectory
        kind="User"
        accounts={accounts}
        selectedId={selectedId}
        onSelect={setSelectedId}
        loading={list.loading && !list.data}
        pagination={list.pagination}
        toolbar={<SearchBar className={directory.search} value={search} onValueChange={setSearch} onClear={() => setSearch('')}
          placeholder={t('users.searchPlaceholder')} aria-label={t('users.searchPlaceholder')} />}
        empty={<EmptyState variant="centered" icon={<UsersSolidIcon size={28} />}
          title={query ? t('users.usersTab.emptyTitleNoMatch') : t('users.usersTab.emptyTitle')}
          description={query
            ? t('users.usersTab.emptyDescriptionNoMatch')
            : t('users.usersTab.emptyDescription')}
          action={query && (
            <Button variant="secondary" onClick={() => setSearch('')}>
              {t('users.usersTab.clearSearch')}
            </Button>
          )} />}
      >
        {selected && (
          <>
            <section className={directory.section}>
              <h4>{t('users.usersTab.cmsAccess')}</h4>
              <dl className={directory.facts}>
                <div><dt>{t('users.fields.role')}</dt><dd>{selected.role.name}</dd></div>
                <div>
                  <dt>{t('users.usersTab.lastLogin')}</dt>
                  <dd>
                    {selected.lastLoginAt
                      ? format.date(selected.lastLoginAt)
                      : t('users.format.never')}
                  </dd>
                </div>
              </dl>
            </section>
            {isOwnerUser(selected) ? <p className={styles.secondaryText}>{t('users.usersTab.ownerAccount')}</p> : canManageUsers && (
              <div className={directory.actions} role="group" aria-label={t('users.usersTab.userActionsLabel')}>
                {selected.invitationPending ? (
                  <Button variant="secondary" size="md"
                    disabled={busy || inviteBlocked !== undefined || !canReinviteSelected}
                    tooltip={(invitations ? inviteBlocked : undefined)
                      ?? (canReinviteSelected ? undefined : t('users.usersTab.cannotAssignRole'))}
                    onClick={() => openInvite(selected.email, selected.role.id)}>
                    {t('users.usersTab.inviteAgain')}
                  </Button>
                ) : (
                  <>
                    <Button variant="secondary" size="md" disabled={busy} onClick={() => openEdit(selected)}>
                      <EditSolidIcon size={14} aria-hidden="true" /> {t('users.usersTab.editUser')}
                    </Button>
                    <Button variant="secondary" size="md" disabled={busy} onClick={() => openResetPassword(selected)}>
                      {t('users.usersTab.resetPassword')}
                    </Button>
                    <Button variant="ghost" size="md" disabled={busy} onClick={() => void toggleStatus(selected)}>
                      {selected.status === 'active'
                        ? t('users.usersTab.suspend')
                        : t('users.usersTab.activate')}
                    </Button>
                  </>
                )}
                <Button variant="ghost" size="md" tone="danger" disabled={busy} onClick={() => remove(selected)}>
                  <TrashSolidIcon size={14} aria-hidden="true" /> {t('users.usersTab.deleteUser')}
                </Button>
              </div>
            )}
          </>
        )}
      </AccountDirectory>

      {inviting && invitations?.link !== false && (
        <InviteAccountDialog title={t('users.usersTab.inviteUser')} initialEmail={inviteEmail} busy={busy} canInvite={Boolean(roleId) && inviteBlocked === undefined}
          mailAvailable={Boolean(invitations?.email)} onClose={closeInvite} onInvite={invite}>
          <div className={dialogStyles.field}>
            <label className={dialogStyles.label} htmlFor={roleFieldId}>{t('users.fields.role')}</label>
            <Select id={roleFieldId} value={roleId} disabled={busy}
              options={[{ value: '', label: t('users.usersTab.chooseRole'), textValue: t('users.usersTab.chooseRole') },
                ...inviteRoles.map((role) => ({ value: role.id, label: role.name, textValue: role.name }))]}
              onChange={(event) => setInviteRole(event.currentTarget.value)} />
          </div>
        </InviteAccountDialog>
      )}
      {invitationLink && <InvitationLinkDialog {...invitationLink} onClose={() => setInvitationLink(null)} />}

      {canManageUsers && dialogMode && (
        <UserDialog
          mode={dialogMode}
          form={userForm}
          roleOptions={assignableRoleOptions}
          statusOptions={statusOptions}
          busy={busy}
          error={error}
          onChange={setUserForm}
          onClose={closeDialog}
          onSubmit={handleSave}
        />
      )}
    </section>
  )
}
