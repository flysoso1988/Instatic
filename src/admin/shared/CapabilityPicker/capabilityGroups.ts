/**
 * Role-edit capability groupings.
 *
 * Every entry in `CAPABILITY_GROUPS` maps to a `<section>` in the role dialog's
 * `CapabilityPicker`. The human-readable label + description for each
 * capability live with the picker (`@admin/shared/CapabilityPicker` →
 * `CAPABILITY_META`), and the group titles are resolved through i18n keys at
 * render time.
 *
 * Adding a new capability: append it to `CORE_CAPABILITIES` (`@core/capabilities`),
 * add it to one of the groups here, and add its meta entry in
 * `CapabilityPicker/capabilityMeta.ts`. The `capability-picker-coverage.test.ts`
 * gate enforces full coverage so a new capability can't quietly disappear from
 * the role-edit UI.
 */
import type { TranslationKey } from '@admin/i18n'
import type { CapabilityPickerGroup } from './CapabilityPicker'

type CapabilityGroup = Omit<CapabilityPickerGroup, 'title'> & { title: TranslationKey }

export const CAPABILITY_GROUPS: readonly CapabilityGroup[] = [
  { title: 'shared.capabilities.groups.dashboard', capabilities: ['dashboard.read'] },
  {
    title: 'shared.capabilities.groups.site',
    capabilities: [
      'site.read',
      'site.structure.edit',
      'site.content.edit',
      'site.style.edit',
      'site.branches.create',
      'site.branches.manage',
    ],
  },
  { title: 'shared.capabilities.groups.pages', capabilities: ['pages.edit', 'pages.publish'] },
  {
    title: 'shared.capabilities.groups.content',
    capabilities: [
      'content.create',
      'content.edit.own',
      'content.edit.any',
      'content.publish.own',
      'content.publish.any',
      'content.manage',
    ],
  },
  {
    title: 'shared.capabilities.groups.data',
    capabilities: [
      'data.custom.tables.read',
      'data.custom.tables.manage',
      'data.system.tables.read',
      'data.system.tables.manage',
      'data.rows.move',
      'data.export',
      'data.import',
    ],
  },
  {
    title: 'shared.capabilities.groups.media',
    capabilities: ['media.read', 'media.write', 'media.replace', 'media.delete'],
  },
  {
    title: 'shared.capabilities.groups.runtimeStorage',
    capabilities: ['runtime.dependencies', 'storage.elect', 'storage.migrate'],
  },
  {
    title: 'shared.capabilities.groups.plugins',
    capabilities: ['plugins.read', 'plugins.configure', 'plugins.install', 'plugins.lifecycle'],
  },
  {
    title: 'shared.capabilities.groups.ai',
    capabilities: ['ai.chat', 'ai.tools.write', 'ai.providers.manage', 'ai.audit.read'],
  },
  { title: 'shared.capabilities.groups.usersRoles', capabilities: ['users.manage', 'roles.manage'] },
  { title: 'shared.capabilities.groups.audit', capabilities: ['audit.read'] },
  { title: 'shared.capabilities.groups.email', capabilities: ['mail.manage'] },
  { title: 'shared.capabilities.groups.members', capabilities: ['members.read', 'members.manage'] },
]
