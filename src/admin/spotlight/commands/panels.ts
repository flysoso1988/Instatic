/**
 * Panels commands — §4.4 of the Command Spotlight master plan.
 *
 * Toggle/open editor side-panels, cycle panel focus, toggle the code editor.
 * All gated to workspace: ['site'] since panels only exist in the site editor.
 *
 * Capability: `site.read` — every panel is a read-only UI affordance. The
 * underlying mutations the panels expose are themselves capability-gated.
 */

import type { Command } from '../types'
import { defineCommand } from '../localize'

const PANEL_CAPABILITY = 'site.read'

export function getPanelsCommands(): Command[] {
  return [
    // ── Explorer panel ───────────────────────────────────────────────────────
    defineCommand({
      id: 'panels.toggleExplorer',
      titleKey: 'spotlight.commands.panels.toggleExplorer.title',
      subtitleKey: 'spotlight.commands.panels.toggleExplorer.subtitle',
      group: 'editor',
      iconName: 'files-stack-2-solid',
      keywords: ['panel', 'explorer', 'layers', 'pages', 'site', 'media', 'sidebar', 'toggle'],
      workspaces: ['site'],
      capability: PANEL_CAPABILITY,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          const { useEditorStore } = await import('@site/store/store')
          useEditorStore.getState().toggleLeftSidebarPanel('explorer')
        } catch (err) {
          console.error('[spotlight] toggleLeftSidebarPanel explorer failed:', err)
        }
      },
    }),

    // ── Explorer → Layers tab ────────────────────────────────────────────────
    defineCommand({
      id: 'panels.showLayers',
      titleKey: 'spotlight.commands.panels.showLayers.title',
      subtitleKey: 'spotlight.commands.panels.showLayers.subtitle',
      group: 'editor',
      iconName: 'list-box-solid',
      keywords: ['panel', 'layers', 'dom', 'tree', 'explorer', 'show'],
      workspaces: ['site'],
      capability: PANEL_CAPABILITY,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          const { useEditorStore } = await import('@site/store/store')
          const store = useEditorStore.getState()
          store.setExplorerPanelTab('layers')
          store.setExplorerPanelOpen(true)
        } catch (err) {
          console.error('[spotlight] show layers failed:', err)
        }
      },
    }),

    // ── Explorer → Site tab ──────────────────────────────────────────────────
    defineCommand({
      id: 'panels.showSite',
      titleKey: 'spotlight.commands.panels.showSite.title',
      subtitleKey: 'spotlight.commands.panels.showSite.subtitle',
      group: 'editor',
      iconName: 'layout-solid',
      keywords: ['panel', 'site', 'pages', 'templates', 'components', 'explorer', 'sidebar', 'show'],
      workspaces: ['site'],
      capability: PANEL_CAPABILITY,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          const { useEditorStore } = await import('@site/store/store')
          const store = useEditorStore.getState()
          store.setExplorerPanelTab('site')
          store.setExplorerPanelOpen(true)
        } catch (err) {
          console.error('[spotlight] show site failed:', err)
        }
      },
    }),

    // ── Explorer → Code tab ──────────────────────────────────────────────────
    defineCommand({
      id: 'panels.showCode',
      titleKey: 'spotlight.commands.panels.showCode.title',
      subtitleKey: 'spotlight.commands.panels.showCode.subtitle',
      group: 'editor',
      iconName: 'code',
      keywords: ['panel', 'code', 'styles', 'stylesheet', 'css', 'scripts', 'js', 'files', 'explorer', 'show'],
      workspaces: ['site'],
      capability: PANEL_CAPABILITY,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          const { useEditorStore } = await import('@site/store/store')
          const store = useEditorStore.getState()
          store.setExplorerPanelTab('code')
          store.setExplorerPanelOpen(true)
        } catch (err) {
          console.error('[spotlight] show code failed:', err)
        }
      },
    }),

    // ── Selectors panel ──────────────────────────────────────────────────────
    defineCommand({
      id: 'panels.toggleSelectors',
      titleKey: 'spotlight.commands.panels.toggleSelectors.title',
      subtitleKey: 'spotlight.commands.panels.toggleSelectors.subtitle',
      group: 'editor',
      iconName: 'code',
      keywords: ['panel', 'selectors', 'css', 'classes', 'toggle'],
      workspaces: ['site'],
      capability: PANEL_CAPABILITY,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          const { useEditorStore } = await import('@site/store/store')
          useEditorStore.getState().toggleLeftSidebarPanel('selectors')
        } catch (err) {
          console.error('[spotlight] toggleLeftSidebarPanel selectors failed:', err)
        }
      },
    }),

    // ── Framework panel ──────────────────────────────────────────────────────
    defineCommand({
      id: 'panels.toggleFramework',
      titleKey: 'spotlight.commands.panels.toggleFramework.title',
      subtitleKey: 'spotlight.commands.panels.toggleFramework.subtitle',
      group: 'editor',
      iconName: 'colors-swatch-solid',
      keywords: ['panel', 'framework', 'colors', 'typography', 'spacing', 'tokens', 'toggle'],
      workspaces: ['site'],
      capability: PANEL_CAPABILITY,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          const { useEditorStore } = await import('@site/store/store')
          useEditorStore.getState().toggleLeftSidebarPanel('framework')
        } catch (err) {
          console.error('[spotlight] toggleLeftSidebarPanel framework failed:', err)
        }
      },
    }),

    // ── Explorer → Media tab ─────────────────────────────────────────────────
    defineCommand({
      id: 'panels.showMedia',
      titleKey: 'spotlight.commands.panels.showMedia.title',
      subtitleKey: 'spotlight.commands.panels.showMedia.subtitle',
      group: 'editor',
      iconName: 'image-solid',
      keywords: ['panel', 'media', 'assets', 'images', 'files', 'explorer', 'show'],
      workspaces: ['site'],
      capability: PANEL_CAPABILITY,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          const { useEditorStore } = await import('@site/store/store')
          const store = useEditorStore.getState()
          store.setExplorerPanelTab('media')
          store.setExplorerPanelOpen(true)
        } catch (err) {
          console.error('[spotlight] show media failed:', err)
        }
      },
    }),

    // ── Dependencies panel ───────────────────────────────────────────────────
    defineCommand({
      id: 'panels.toggleDependencies',
      titleKey: 'spotlight.commands.panels.toggleDependencies.title',
      subtitleKey: 'spotlight.commands.panels.toggleDependencies.subtitle',
      group: 'editor',
      iconName: 'package-solid',
      keywords: ['panel', 'dependencies', 'packages', 'plugins', 'toggle'],
      workspaces: ['site'],
      capability: PANEL_CAPABILITY,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          const { useEditorStore } = await import('@site/store/store')
          useEditorStore.getState().toggleLeftSidebarPanel('dependencies')
        } catch (err) {
          console.error('[spotlight] toggleLeftSidebarPanel dependencies failed:', err)
        }
      },
    }),

    // ── AI Assistant panel ───────────────────────────────────────────────────
    defineCommand({
      id: 'panels.toggleAgent',
      titleKey: 'spotlight.commands.panels.toggleAgent.title',
      subtitleKey: 'spotlight.commands.panels.toggleAgent.subtitle',
      group: 'editor',
      iconName: 'sparkles-solid',
      keywords: ['panel', 'ai', 'assistant', 'agent', 'claude', 'toggle'],
      workspaces: ['site'],
      capability: PANEL_CAPABILITY,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          const { useEditorStore } = await import('@site/store/store')
          useEditorStore.getState().toggleLeftSidebarPanel('agent')
        } catch (err) {
          console.error('[spotlight] toggleLeftSidebarPanel agent failed:', err)
        }
      },
    }),

    // ── Properties panel ─────────────────────────────────────────────────────
    defineCommand({
      id: 'panels.toggleProperties',
      titleKey: 'spotlight.commands.panels.toggleProperties.title',
      subtitleKey: 'spotlight.commands.panels.toggleProperties.subtitle',
      group: 'editor',
      iconName: 'sliders-horizontal',
      keywords: ['panel', 'properties', 'inspector', 'toggle'],
      workspaces: ['site'],
      capability: PANEL_CAPABILITY,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          const { useEditorStore } = await import('@site/store/store')
          useEditorStore.getState().togglePropertiesPanel()
        } catch (err) {
          console.error('[spotlight] togglePropertiesPanel failed:', err)
        }
      },
    }),

    // ── Code editor panel ────────────────────────────────────────────────────
    defineCommand({
      id: 'panels.toggleCodeEditor',
      titleKey: 'spotlight.commands.panels.toggleCodeEditor.title',
      subtitleKey: 'spotlight.commands.panels.toggleCodeEditor.subtitle',
      group: 'editor',
      iconName: 'code',
      keywords: ['panel', 'code', 'editor', 'file', 'toggle'],
      workspaces: ['site'],
      capability: PANEL_CAPABILITY,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          const { useEditorStore } = await import('@site/store/store')
          const store = useEditorStore.getState()
          store.setCodeEditorPanelOpen(!store.codeEditorPanelOpen)
        } catch (err) {
          console.error('[spotlight] toggleCodeEditorPanel failed:', err)
        }
      },
    }),

    // ── Cycle panel focus ────────────────────────────────────────────────────
    defineCommand({
      id: 'panels.cycleFocus',
      titleKey: 'spotlight.commands.panels.cycleFocus.title',
      subtitleKey: 'spotlight.commands.panels.cycleFocus.subtitle',
      group: 'editor',
      iconName: 'arrows-horizontal',
      keywords: ['panel', 'focus', 'cycle', 'keyboard', 'navigate'],
      workspaces: ['site'],
      capability: PANEL_CAPABILITY,
      keepOpenAfterRun: false,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          const { useEditorStore } = await import('@site/store/store')
          useEditorStore.getState().cycleFocusedPanel()
        } catch (err) {
          console.error('[spotlight] cycleFocusedPanel failed:', err)
        }
      },
    }),
  ]
}
