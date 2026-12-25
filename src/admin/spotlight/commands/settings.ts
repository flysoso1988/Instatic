/**
 * Settings commands — §4.1 (open settings) + §4.8 (editor preferences).
 *
 * Two sources:
 *   1. Static "open settings" commands for each section.
 *   2. Derived commands from PREFERENCE_CATALOG — one toggle command per
 *      boolean preference, one select command per static-select preference.
 *      Dynamic-select prefs (e.g. defaultBreakpoint) are excluded — their
 *      options depend on runtime site data and belong in a scope provider.
 *
 * No hand-mirroring: the catalog is the single source of truth.
 */

import { PREFERENCE_CATALOG } from '@admin/pages/site/preferences/catalog'
import {
  readEditorPreferenceBool,
  setEditorPreference,
  setEditorSelectPreference,
} from '@admin/pages/site/preferences/editorPreferences'
import type { Command } from '../types'
import { defineArg, defineCommand } from '../localize'

// ─── Static section commands ──────────────────────────────────────────────────

const SECTION_COMMANDS: Command[] = [
  defineCommand({
    id: 'settings.open',
    titleKey: 'spotlight.commands.settings.open.title',
    subtitleKey: 'spotlight.commands.settings.open.subtitle',
    group: 'settings',
    iconName: 'settings-cog-solid',
    keywords: ['settings', 'preferences', 'config', 'configuration', 'options'],
    workspaces: ['site'],
    capability: 'site.read',
    run: async (ctx) => {
      ctx.closeSpotlight()
      const { useEditorStore } = await import('@site/store/store')
      useEditorStore.getState().openSettings()
    },
  }),
  defineCommand({
    id: 'settings.openPreferences',
    titleKey: 'spotlight.commands.settings.openPreferences.title',
    subtitleKey: 'spotlight.commands.settings.openPreferences.subtitle',
    group: 'settings',
    iconName: 'sliders-horizontal',
    keywords: ['settings', 'preferences', 'autosave', 'editor', 'behavior'],
    workspaces: ['site'],
    capability: 'site.read',
    run: async (ctx) => {
      ctx.closeSpotlight()
      const { useEditorStore } = await import('@site/store/store')
      useEditorStore.getState().openSettings('preferences')
    },
  }),
  defineCommand({
    id: 'settings.openPublishing',
    titleKey: 'spotlight.commands.settings.openPublishing.title',
    subtitleKey: 'spotlight.commands.settings.openPublishing.subtitle',
    group: 'settings',
    iconName: 'send-solid',
    keywords: ['settings', 'publishing', 'deploy', 'production', 'domain'],
    workspaces: ['site'],
    capability: 'site.read',
    run: async (ctx) => {
      ctx.closeSpotlight()
      const { useEditorStore } = await import('@site/store/store')
      useEditorStore.getState().openSettings('publishing')
    },
  }),
]

// ─── Derived preference commands ──────────────────────────────────────────────
// One command per boolean preference (toggle), one per static select preference.

function buildPrefCommands(): Command[] {
  const commands: Command[] = []

  for (const pref of PREFERENCE_CATALOG) {
    if (pref.type === 'boolean') {
      commands.push(defineCommand({
        id: `settings.pref.${pref.id}`,
        titleKey: 'spotlight.commands.settings.togglePreference',
        titleParamKeys: { label: pref.labelKey },
        subtitleKey: pref.descriptionKey,
        group: 'settings',
        iconName: 'sliders-horizontal',
        keywords: [pref.id.toLowerCase(), pref.category, 'preference', 'toggle'],
        workspaces: ['site'],
        capability: 'site.read',
        run: (ctx) => {
          ctx.closeSpotlight()
          const current = readEditorPreferenceBool(pref.id)
          setEditorPreference(pref.id, !current)
        },
      }))
    } else if (pref.type === 'select') {
      // Build a select arg from static options
      commands.push(defineCommand({
        id: `settings.pref.${pref.id}`,
        titleKey: 'spotlight.commands.settings.setPreference',
        titleParamKeys: { label: pref.labelKey },
        subtitleKey: pref.descriptionKey,
        group: 'settings',
        iconName: 'sliders-horizontal',
        keywords: [pref.id.toLowerCase(), pref.category, 'preference', 'select'],
        workspaces: ['site'],
        capability: 'site.read',
        args: [
          defineArg({
            id: 'value',
            labelKey: pref.labelKey,
            type: 'select',
            options: pref.options.map((o) => ({ value: o.value, labelKey: o.labelKey })),
          }),
        ],
        run: (ctx) => {
          ctx.closeSpotlight()
          const value = ctx.args['value']
          if (value) setEditorSelectPreference(pref.id, value)
        },
      }))
    }
    // Dynamic-select prefs are excluded — options depend on runtime site data.
  }

  return commands
}

export function getSettingsCommands(): Command[] {
  return [...SECTION_COMMANDS, ...buildPrefCommands()]
}
