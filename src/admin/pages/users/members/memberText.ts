import {
  t as translateNow,
  formatDate as formatLocaleDate,
  type TFunction,
  type TranslationKey,
} from '@admin/i18n'

export interface DateFormatFn {
  date: (value: Date | number | string, options?: Intl.DateTimeFormatOptions) => string
}

const EVENT_LABEL_KEYS: Record<string, TranslationKey> = {
  signup: 'users.memberEvents.signup',
  verified: 'users.memberEvents.verified',
  login: 'users.memberEvents.login',
  login_failed: 'users.memberEvents.login_failed',
  logout: 'users.memberEvents.logout',
  app_connected: 'users.memberEvents.app_connected',
  app_disconnected: 'users.memberEvents.app_disconnected',
  magic_link_requested: 'users.memberEvents.magic_link_requested',
  password_reset_requested: 'users.memberEvents.password_reset_requested',
  password_reset: 'users.memberEvents.password_reset',
  password_changed: 'users.memberEvents.password_changed',
  email_change_requested: 'users.memberEvents.email_change_requested',
  email_changed: 'users.memberEvents.email_changed',
  profile_updated: 'users.memberEvents.profile_updated',
  deleted: 'users.memberEvents.deleted',
  created_by_plugin: 'users.memberEvents.created_by_plugin',
  invited: 'users.memberEvents.invited',
  suspended: 'users.memberEvents.suspended',
  unsuspended: 'users.memberEvents.unsuspended',
  signed_out_by_admin: 'users.memberEvents.signed_out_by_admin',
  app_disconnected_by_admin: 'users.memberEvents.app_disconnected_by_admin',
  tag_granted: 'users.memberEvents.tag_granted',
  tag_revoked: 'users.memberEvents.tag_revoked',
}

/** A member event in plain words. An unknown kind is shown as written, never hidden. */
export function eventLabel(kind: string): string {
  const key = EVENT_LABEL_KEYS[kind]
  return key ? translateNow(key) : kind.replace(/_/g, ' ')
}

/** Where a tag came from: an administrator, or the plugin that granted it. */
export function tagSourceLabel(source: string): string {
  return source === 'admin'
    ? translateNow('users.memberEvents.sourceAddedByAdmin')
    : translateNow('users.memberEvents.sourceGrantedBy', { source })
}

export function formatDateTime(iso: string): string {
  return formatLocaleDate(iso, { dateStyle: 'medium', timeStyle: 'short' })
}

export function formatDate(iso: string): string {
  return formatLocaleDate(iso, { dateStyle: 'medium' })
}

/** Terse age: "just now", "5m ago", "3h ago", "2d ago", then a locale date. */
export function formatAgo(epochMs: number, t: TFunction, format: DateFormatFn): string {
  const ms = Date.now() - epochMs
  if (Number.isNaN(ms)) return ''
  const minutes = Math.floor(ms / 60000)
  if (minutes < 1) return t('users.time.justNow')
  if (minutes < 60) return t('users.time.minutesAgo', { count: minutes })
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t('users.time.hoursAgo', { count: hours })
  const days = Math.floor(hours / 24)
  if (days < 7) return t('users.time.daysAgo', { count: days })
  return format.date(epochMs)
}
