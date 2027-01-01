/**
 * Pure formatting / labelling helpers used across the Users workspace.
 *
 * Everything here is pure: no React, no API calls, no DOM. The functions
 * convert raw CMS values into the strings the UI shows.
 */
import type { CmsCurrentUser } from '@core/persistence'
import { t as translateNow, type TFunction, type TranslationKey } from '@admin/i18n'
import type { Tab } from '../types'

export function isOwnerUser(user: CmsCurrentUser): boolean {
  return user.role.slug === 'owner'
}

export function statusLabel(status: CmsCurrentUser['status']): string {
  return status === 'active'
    ? translateNow('users.status.active')
    : translateNow('users.status.suspended')
}

export function formatCapabilitySummary(capabilities: string[], t: TFunction): string {
  if (capabilities.length === 0) return t('users.format.noCapabilities')
  return t('users.format.capabilityCount', { count: capabilities.length })
}

const TAB_LABEL_KEYS: Record<Tab, TranslationKey> = {
  users: 'users.tabs.users',
  members: 'users.tabs.members',
  roles: 'users.tabs.roles',
  audit: 'users.tabs.audit',
}

export function tabLabel(tab: Tab, t: TFunction): string {
  return t(TAB_LABEL_KEYS[tab])
}
