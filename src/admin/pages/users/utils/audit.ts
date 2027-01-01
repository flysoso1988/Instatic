import type { CmsAuditEvent, CmsCurrentUser, CmsRole } from '@core/persistence'
import { t as translateNow } from '@admin/i18n'
import { statusLabel } from './format'

function metadataString(metadata: Record<string, unknown>, key: string): string | null {
  const value = metadata[key]
  return typeof value === 'string' && value.trim() ? value : null
}

function capitalize(value: string): string {
  return value ? `${value[0]?.toUpperCase()}${value.slice(1)}` : value
}

function humanizeActionId(action: string): string {
  const words = action.split('.').filter(Boolean)
  if (words.length === 0) return translateNow('users.audit.unknownActivity')
  return capitalize(words.join(' '))
}

function dataTableLabel(event: CmsAuditEvent): string {
  return metadataString(event.metadata, 'name')
    ?? metadataString(event.metadata, 'slug')
    ?? event.targetId
    ?? translateNow('users.audit.unknownTable')
}

function dataRowLabel(event: CmsAuditEvent): string {
  return metadataString(event.metadata, 'slug')
    ?? event.targetId
    ?? translateNow('users.audit.unknownRow')
}

function aiCredentialLabel(event: CmsAuditEvent): string {
  return metadataString(event.metadata, 'displayLabel')
    ?? event.targetId
    ?? translateNow('users.audit.aiCredentialFallback')
}

function aiScopeLabel(event: CmsAuditEvent): string {
  return metadataString(event.metadata, 'scope')
    ?? event.targetId
    ?? translateNow('users.audit.aiScopeFallback')
}

export function auditActor(event: CmsAuditEvent): string {
  return event.actorUserId
    ? translateNow('users.audit.actorBy', { actor: event.actorLabel ?? event.actorUserId })
    : translateNow('users.audit.actorSystem')
}

function roleName(
  roleId: string | null,
  rolesById: Map<string, CmsRole>,
  fallback: string | null = null,
): string | null {
  if (!roleId) return null
  return rolesById.get(roleId)?.name ?? fallback ?? roleId
}

function auditTargetRole(event: CmsAuditEvent, rolesById: Map<string, CmsRole>): string | null {
  if (event.targetType !== 'role') return null
  return roleName(
    event.targetId,
    rolesById,
    event.targetLabel ?? metadataString(event.metadata, 'name') ?? metadataString(event.metadata, 'slug'),
  )
}

export function auditTitle(
  event: CmsAuditEvent,
  rolesById: Map<string, CmsRole>,
): string {
  const targetUser = event.targetLabel ?? event.targetId ?? translateNow('users.audit.unknownUser')
  const role = auditTargetRole(event, rolesById)
  const email = metadataString(event.metadata, 'email')
  const member = email ?? translateNow('users.audit.unknown')
  const pluginId = metadataString(event.metadata, 'pluginId')
    ?? event.targetId
    ?? translateNow('users.audit.pluginFallback')
  const dataTable = dataTableLabel(event)
  const dataRow = dataRowLabel(event)
  const aiCredential = aiCredentialLabel(event)
  const aiScope = aiScopeLabel(event)

  switch (event.action) {
    case 'login.success':
      return translateNow('users.audit.titles.loginSuccess', {
        actor: event.actorUserId
          ? (event.actorLabel ?? event.actorUserId)
          : email ?? translateNow('users.audit.userFallback'),
      })
    case 'login.failure':
      return translateNow('users.audit.titles.loginFailure', { target: email ?? targetUser })
    case 'login.locked':
      return translateNow('users.audit.titles.userLocked', { target: targetUser })
    case 'login.unlocked':
      return translateNow('users.audit.titles.userUnlocked', { target: targetUser })
    case 'login.rate_limited':
      return email
        ? translateNow('users.audit.titles.rateLimitedFor', { email })
        : translateNow('users.audit.titles.rateLimited')
    case 'logout':
      return translateNow('users.audit.titles.logout', {
        actor: event.actorUserId
          ? (event.actorLabel ?? event.actorUserId)
          : translateNow('users.audit.userFallback'),
      })
    case 'user.invite':
      return translateNow('users.audit.titles.userInvite', { target: targetUser })
    case 'user.invite.accept':
      return translateNow('users.audit.titles.userInviteAccept', { target: targetUser })
    case 'user.create':
      return translateNow('users.audit.titles.userCreate', { target: targetUser })
    case 'user.update':
      return translateNow('users.audit.titles.userUpdate', { target: targetUser })
    case 'user.delete':
      return translateNow('users.audit.titles.userDelete', { target: targetUser })
    case 'user.suspend':
      return translateNow('users.audit.titles.userSuspend', { target: targetUser })
    case 'password.change':
      return translateNow('users.audit.titles.passwordChange', { target: targetUser })
    case 'password.reset.request':
      return translateNow('users.audit.titles.passwordResetRequest', { target: targetUser })
    case 'password.reset':
      return translateNow('users.audit.titles.passwordReset', { target: targetUser })
    case 'password.reset.offline':
      return event.metadata['mfaCleared'] === true
        ? translateNow('users.audit.titles.passwordResetOfflineMfa', { target: targetUser })
        : translateNow('users.audit.titles.passwordResetOffline', { target: targetUser })
    case 'role.create':
      return translateNow('users.audit.titles.roleCreate', {
        role: role ?? translateNow('users.audit.roleFallback'),
      })
    case 'role.update':
      return translateNow('users.audit.titles.roleUpdate', {
        role: role ?? translateNow('users.audit.roleFallback'),
      })
    case 'role.delete':
      return translateNow('users.audit.titles.roleDelete', {
        role: role ?? event.targetId ?? translateNow('users.audit.roleFallback'),
      })
    case 'role.assign':
      return translateNow('users.audit.titles.roleAssign', { target: targetUser })
    case 'data.table.create':
      return translateNow('users.audit.titles.dataTableCreate', { table: dataTable })
    case 'data.table.update':
      return translateNow('users.audit.titles.dataTableUpdate', { table: dataTable })
    case 'data.table.delete':
      return translateNow('users.audit.titles.dataTableDelete', { table: dataTable })
    case 'data.table.access':
      return translateNow('users.audit.titles.dataTableAccess', { table: dataTable })
    case 'data.row.create':
      return translateNow('users.audit.titles.dataRowCreate', { row: dataRow })
    case 'data.row.update':
      return translateNow('users.audit.titles.dataRowUpdate', { row: dataRow })
    case 'data.row.delete':
      return translateNow('users.audit.titles.dataRowDelete', { row: dataRow })
    case 'data.row.publish':
      return translateNow('users.audit.titles.dataRowPublish', { row: dataRow })
    case 'data.row.schedule':
      return translateNow('users.audit.titles.dataRowSchedule', { row: dataRow })
    case 'data.row.schedule.cancel':
      return translateNow('users.audit.titles.dataRowScheduleCancel', { row: dataRow })
    case 'data.row.publishedAt':
      return translateNow('users.audit.titles.dataRowPublishedAt', { row: dataRow })
    case 'data.row.status':
      return translateNow('users.audit.titles.dataRowStatus', { row: dataRow })
    case 'data.row.move':
      return translateNow('users.audit.titles.dataRowMove', { row: dataRow })
    case 'data.author.assign':
      return translateNow('users.audit.titles.dataAuthorAssign', { row: dataRow })
    case 'publish':
      return translateNow('users.audit.titles.publish')
    case 'plugin.install':
      return translateNow('users.audit.titles.pluginInstall', { plugin: pluginId })
    case 'plugin.update':
      return translateNow('users.audit.titles.pluginUpdate', { plugin: pluginId })
    case 'plugin.enable':
      return translateNow('users.audit.titles.pluginEnable', { plugin: pluginId })
    case 'plugin.disable':
      return translateNow('users.audit.titles.pluginDisable', { plugin: pluginId })
    case 'plugin.delete':
      return translateNow('users.audit.titles.pluginDelete', { plugin: pluginId })
    case 'plugin.pack.install':
      return translateNow('users.audit.titles.pluginPackInstall', { plugin: pluginId })
    case 'plugin.settings.update':
      return translateNow('users.audit.titles.pluginSettingsUpdate', { plugin: pluginId })
    case 'mail.connector.create':
      return translateNow('users.audit.titles.mailConnectorCreate', {
        label: metadataString(event.metadata, 'label') ?? '',
      }).replace('  ', ' ')
    case 'mail.connector.delete':
      return translateNow('users.audit.titles.mailConnectorDelete', {
        label: metadataString(event.metadata, 'label') ?? '',
      }).replace('  ', ' ')
    case 'mail.connector.secret':
      return translateNow('users.audit.titles.mailConnectorSecret', {
        label: metadataString(event.metadata, 'label') ?? '',
      }).replace('  ', ' ')
    case 'mail.defaults.update':
      return translateNow('users.audit.titles.mailDefaultsUpdate')
    case 'mail.template.update':
      return translateNow('users.audit.titles.mailTemplateUpdate', {
        id: event.targetId ?? '',
      })
    case 'mail.template.reset':
      return translateNow('users.audit.titles.mailTemplateReset', {
        id: event.targetId ?? '',
      })
    case 'member.invite':
      return translateNow('users.audit.titles.memberInvite', { member })
    case 'member.create':
      return translateNow('users.audit.titles.memberCreate', { member, plugin: pluginId })
    case 'member.suspend':
      return translateNow('users.audit.titles.memberSuspend', { member })
    case 'member.unsuspend':
      return translateNow('users.audit.titles.memberUnsuspend', { member })
    case 'member.export':
      return translateNow('users.audit.titles.memberExport', { member })
    case 'member.signout':
      return translateNow('users.audit.titles.memberSignout', { member })
    case 'member.delete':
      return translateNow('users.audit.titles.memberDelete', { member })
    case 'member.tag.grant':
      return translateNow('users.audit.titles.memberTagGrant', {
        member,
        tag: metadataString(event.metadata, 'tag') ?? '',
      })
    case 'member.tag.revoke':
      return translateNow('users.audit.titles.memberTagRevoke', {
        member,
        tag: metadataString(event.metadata, 'tag') ?? '',
      })
    case 'member.settings.update':
      return translateNow('users.audit.titles.memberSettingsUpdate')
    case 'member.app.create':
      return translateNow('users.audit.titles.memberAppCreate', {
        name: metadataString(event.metadata, 'name') ?? translateNow('users.audit.unknown'),
      })
    case 'member.app.delete':
      return translateNow('users.audit.titles.memberAppDelete', {
        name: metadataString(event.metadata, 'name') ?? translateNow('users.audit.unknown'),
      })
    case 'member.app.disconnect':
      return translateNow('users.audit.titles.memberAppDisconnect', {
        member,
        app: metadataString(event.metadata, 'app') ?? translateNow('users.audit.unknown'),
      })
    case 'ai.credential.created':
      return translateNow('users.audit.titles.aiCredentialCreated', { credential: aiCredential })
    case 'ai.credential.updated':
      return translateNow('users.audit.titles.aiCredentialUpdated', { credential: aiCredential })
    case 'ai.credential.deleted':
      return translateNow('users.audit.titles.aiCredentialDeleted', { credential: aiCredential })
    case 'ai.credential.tested':
      return translateNow('users.audit.titles.aiCredentialTested', { credential: aiCredential })
    case 'ai.default.updated':
      return translateNow('users.audit.titles.aiDefaultUpdated', { scope: aiScope })
    case 'ai.default.cleared':
      return translateNow('users.audit.titles.aiDefaultCleared', { scope: aiScope })
    case 'ai.chat.started':
      return translateNow('users.audit.titles.aiChatStarted', { scope: aiScope })
    case 'ai.chat.completed':
      return translateNow('users.audit.titles.aiChatCompleted', { scope: aiScope })
    case 'ai.chat.failed':
      return translateNow('users.audit.titles.aiChatFailed', { scope: aiScope })
    case 'service_account.created':
      return translateNow('users.audit.titles.serviceAccountCreated')
    case 'service_account.authorized':
      return translateNow('users.audit.titles.serviceAccountAuthorized')
    case 'service_account.renewed':
      return translateNow('users.audit.titles.serviceAccountRenewed')
    case 'service_account.revoked':
      return translateNow('users.audit.titles.serviceAccountRevoked')
    case 'ai.mcp_connector.created':
      return translateNow('users.audit.titles.mcpConnectorCreated')
    case 'ai.mcp_connector.revoked':
      return translateNow('users.audit.titles.mcpConnectorRevoked')
    default:
      return humanizeActionId(event.action)
  }
}

export function auditDetails(event: CmsAuditEvent, rolesById: Map<string, CmsRole>): string[] {
  const details: string[] = []
  const roleId = metadataString(event.metadata, 'roleId')
  const status = metadataString(event.metadata, 'status')
  if (roleId) {
    details.push(translateNow('users.audit.detailRole', {
      role: roleName(roleId, rolesById, event.metadataLabels.roleId) ?? roleId,
    }))
  }
  if (status) {
    details.push(translateNow('users.audit.detailStatus', {
      status: statusLabel(status as CmsCurrentUser['status']),
    }))
  }
  if (event.ipAddress && event.ipAddress !== 'unknown') {
    details.push(translateNow('users.audit.detailIp', { ip: event.ipAddress }))
  }
  return details
}
