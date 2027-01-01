/**
 * Framework commands — quick-jump access to the consolidated Framework panel
 * and the Manage Core Framework dialog.
 *
 * The panel hosts Home / Colors / Typography / Space tabs; these commands open
 * the panel and select a tab, or open the import/remove dialog directly.
 *
 * Capability: `site.style.edit` — the Framework panel manages design tokens,
 * which is a style-edit operation.
 */

import type { Command } from '../types'
import { defineCommand } from '../localize'

const FRAMEWORK_CAPABILITY = 'site.style.edit'

// Local mirror of the Framework panel's tab union — spotlight commands must not
// import editor-store internals (slices/types). Gated by
// spotlight-no-direct-store-mutation.test.ts.
type FrameworkPanelTab = 'home' | 'colors' | 'typography' | 'spacing'

/** Open the Framework panel and switch it to the given tab. */
async function openFrameworkTab(tab: FrameworkPanelTab): Promise<void> {
  const { useEditorStore } = await import('@site/store/store')
  const state = useEditorStore.getState()
  state.setLeftSidebarPanel('framework')
  state.setFrameworkPanelTab(tab)
}

export function getFrameworkCommands(): Command[] {
  return [
    defineCommand({
      id: 'framework.open',
      titleKey: 'spotlight.commands.framework.open.title',
      subtitleKey: 'spotlight.commands.framework.open.subtitle',
      group: 'framework',
      iconName: 'colors-swatch-solid',
      keywords: ['framework', 'design', 'tokens', 'overview', 'home', 'open'],
      workspaces: ['site'],
      capability: FRAMEWORK_CAPABILITY,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          await openFrameworkTab('home')
        } catch (err) {
          console.error('[spotlight] openFramework failed:', err)
        }
      },
    }),

    defineCommand({
      id: 'framework.openColors',
      titleKey: 'spotlight.commands.framework.openColors.title',
      subtitleKey: 'spotlight.commands.framework.openColors.subtitle',
      group: 'framework',
      iconName: 'colors-swatch-solid',
      keywords: ['colors', 'tokens', 'palette', 'design', 'framework', 'open'],
      workspaces: ['site'],
      capability: FRAMEWORK_CAPABILITY,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          await openFrameworkTab('colors')
        } catch (err) {
          console.error('[spotlight] openColors failed:', err)
        }
      },
    }),

    defineCommand({
      id: 'framework.openTypography',
      titleKey: 'spotlight.commands.framework.openTypography.title',
      subtitleKey: 'spotlight.commands.framework.openTypography.subtitle',
      group: 'framework',
      iconName: 'braces',
      keywords: ['typography', 'fonts', 'type', 'tokens', 'design', 'framework', 'open'],
      workspaces: ['site'],
      capability: FRAMEWORK_CAPABILITY,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          await openFrameworkTab('typography')
        } catch (err) {
          console.error('[spotlight] openTypography failed:', err)
        }
      },
    }),

    defineCommand({
      id: 'framework.openSpacing',
      titleKey: 'spotlight.commands.framework.openSpacing.title',
      subtitleKey: 'spotlight.commands.framework.openSpacing.subtitle',
      group: 'framework',
      iconName: 'proportions-solid',
      keywords: ['spacing', 'gaps', 'padding', 'margin', 'tokens', 'design', 'framework', 'open'],
      workspaces: ['site'],
      capability: FRAMEWORK_CAPABILITY,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          await openFrameworkTab('spacing')
        } catch (err) {
          console.error('[spotlight] openSpacing failed:', err)
        }
      },
    }),

    defineCommand({
      id: 'framework.manage',
      titleKey: 'spotlight.commands.framework.manage.title',
      subtitleKey: 'spotlight.commands.framework.manage.subtitle',
      group: 'framework',
      iconName: 'sliders-horizontal',
      keywords: ['framework', 'core', 'import', 'remove', 'prune', 'manage', 'preset', 'tokens'],
      workspaces: ['site'],
      capability: FRAMEWORK_CAPABILITY,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          const { useEditorStore } = await import('@site/store/store')
          const state = useEditorStore.getState()
          state.setLeftSidebarPanel('framework')
          state.setFrameworkManagerOpen(true)
        } catch (err) {
          console.error('[spotlight] manageFramework failed:', err)
        }
      },
    }),
  ]
}
