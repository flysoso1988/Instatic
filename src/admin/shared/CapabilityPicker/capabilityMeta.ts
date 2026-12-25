/**
 * Capability presentation metadata — the i18n keys for the human-readable label
 * + description rendered next to each capability checkbox so admins don't have
 * to decode raw permission strings like `site.structure.edit`.
 *
 * Co-located with `CapabilityPicker` (its only renderer). Consumed by the role
 * dialog and the MCP connector dialog. Coverage (every `CoreCapability` has an
 * entry) is gated by `capability-picker-coverage.test.ts`.
 */
import { t as translateNow, type TranslationKey } from '@admin/i18n'
import type { CoreCapability } from '@core/capabilities'

export interface CapabilityMeta {
  /** Translation key for the label rendered next to the checkbox. */
  label: TranslationKey
  /** Translation key for the short, plain-language description of what this capability grants. */
  description: TranslationKey
}

function metaFor(capability: CoreCapability): CapabilityMeta {
  const slug = capability.replace(/\./g, '_')
  return {
    label: `shared.capabilities.meta.${slug}.label` as TranslationKey,
    description: `shared.capabilities.meta.${slug}.description` as TranslationKey,
  }
}

export const CAPABILITY_META = {
  'dashboard.read': metaFor('dashboard.read'),
  'site.read': metaFor('site.read'),
  'site.structure.edit': metaFor('site.structure.edit'),
  'site.content.edit': metaFor('site.content.edit'),
  'site.style.edit': metaFor('site.style.edit'),
  'site.branches.create': metaFor('site.branches.create'),
  'site.branches.manage': metaFor('site.branches.manage'),
  'pages.edit': metaFor('pages.edit'),
  'pages.publish': metaFor('pages.publish'),
  'content.create': metaFor('content.create'),
  'content.edit.own': metaFor('content.edit.own'),
  'content.edit.any': metaFor('content.edit.any'),
  'content.publish.own': metaFor('content.publish.own'),
  'content.publish.any': metaFor('content.publish.any'),
  'content.manage': metaFor('content.manage'),
  'media.read': metaFor('media.read'),
  'media.write': metaFor('media.write'),
  'media.replace': metaFor('media.replace'),
  'media.delete': metaFor('media.delete'),
  'runtime.dependencies': metaFor('runtime.dependencies'),
  'storage.elect': metaFor('storage.elect'),
  'storage.migrate': metaFor('storage.migrate'),
  'plugins.read': metaFor('plugins.read'),
  'plugins.configure': metaFor('plugins.configure'),
  'plugins.install': metaFor('plugins.install'),
  'plugins.lifecycle': metaFor('plugins.lifecycle'),
  'users.manage': metaFor('users.manage'),
  'roles.manage': metaFor('roles.manage'),
  'audit.read': metaFor('audit.read'),
  'mail.manage': metaFor('mail.manage'),
  'members.read': metaFor('members.read'),
  'members.manage': metaFor('members.manage'),
  'data.custom.tables.read': metaFor('data.custom.tables.read'),
  'data.custom.tables.manage': metaFor('data.custom.tables.manage'),
  'data.system.tables.read': metaFor('data.system.tables.read'),
  'data.system.tables.manage': metaFor('data.system.tables.manage'),
  'data.rows.move': metaFor('data.rows.move'),
  'data.export': metaFor('data.export'),
  'data.import': metaFor('data.import'),
  'ai.chat': metaFor('ai.chat'),
  'ai.tools.write': metaFor('ai.tools.write'),
  'ai.providers.manage': metaFor('ai.providers.manage'),
  'ai.audit.read': metaFor('ai.audit.read'),
} satisfies Record<CoreCapability, CapabilityMeta>

/**
 * Human-readable label for a capability — falls back to the raw ID for any
 * value not in the meta map (defensive: a stored role/connector may reference
 * a capability since removed from the codebase).
 */
export function capabilityLabel(capability: string): string {
  const meta = (CAPABILITY_META as Record<string, CapabilityMeta>)[capability]
  return meta ? translateNow(meta.label) : capability
}
