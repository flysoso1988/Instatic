import type { CmsCurrentUser } from '@core/persistence'
import type { CoreCapability } from '@core/capabilities'
import { hasCapability } from '@admin/access'
import type { CapabilityPickerGroup } from '@admin/shared/CapabilityPicker'
import type { TFunction, TranslationKey } from '@admin/i18n'

interface McpCapabilityGroupDefinition {
  titleKey: TranslationKey
  capabilities: readonly CoreCapability[]
}

export const MCP_CAPABILITY_GROUPS: readonly McpCapabilityGroupDefinition[] = [
  {
    titleKey: 'ai.mcp.capabilities.groups.read',
    capabilities: ['site.read', 'content.manage', 'data.custom.tables.read', 'data.system.tables.read', 'media.read'],
  },
  {
    titleKey: 'ai.mcp.capabilities.groups.allowWrites',
    capabilities: ['ai.tools.write'],
  },
  {
    titleKey: 'ai.mcp.capabilities.groups.siteEditing',
    capabilities: ['site.structure.edit', 'site.content.edit', 'site.style.edit'],
  },
  {
    titleKey: 'ai.mcp.capabilities.groups.pages',
    capabilities: ['pages.edit', 'pages.publish'],
  },
  {
    titleKey: 'ai.mcp.capabilities.groups.content',
    capabilities: ['content.create', 'content.edit.own', 'content.edit.any', 'content.publish.own', 'content.publish.any'],
  },
  {
    titleKey: 'ai.mcp.capabilities.groups.media',
    capabilities: ['media.write', 'media.replace', 'media.delete'],
  },
]

const READ_CAPABILITIES = new Set<CoreCapability>(MCP_CAPABILITY_GROUPS[0].capabilities)

export function availableMcpCapabilityGroups(
  currentUser: CmsCurrentUser | null,
  t: TFunction,
): CapabilityPickerGroup[] {
  return MCP_CAPABILITY_GROUPS
    .map((group) => ({
      title: t(group.titleKey),
      capabilities: group.capabilities.filter(
        (capability) => !currentUser || hasCapability(currentUser, capability),
      ),
    }))
    .filter((group) => group.capabilities.length > 0)
}

export function defaultMcpReadCapabilities(
  groups: readonly CapabilityPickerGroup[],
): Set<CoreCapability> {
  return new Set(
    groups.flatMap((group) => group.capabilities).filter((capability) => READ_CAPABILITIES.has(capability)),
  )
}
