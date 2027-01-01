/**
 * Settings scope — navigate settings sections.
 *
 * Returns commands for opening each section of the Settings modal.
 */

import type { Scope, Command } from '../types'
import { defineCommand } from '../localize'

const SETTINGS_COMMANDS: Command[] = [
  defineCommand({
    id: 'scope.settings.general',
    titleKey: 'spotlight.scopes.settings.commands.general.title',
    subtitleKey: 'spotlight.scopes.settings.commands.general.subtitle',
    group: 'settings',
    iconName: 'settings-cog-solid',
    keywords: ['general', 'site', 'name', 'description'],
    workspaces: ['site'],
    run: async (ctx) => {
      ctx.closeSpotlight()
      const { useEditorStore } = await import('@site/store/store')
      useEditorStore.getState().openSettings('general')
    },
  }),
  defineCommand({
    id: 'scope.settings.publishing',
    titleKey: 'spotlight.scopes.settings.commands.publishing.title',
    subtitleKey: 'spotlight.scopes.settings.commands.publishing.subtitle',
    group: 'settings',
    iconName: 'send-solid',
    keywords: ['publishing', 'deploy', 'production', 'domain'],
    workspaces: ['site'],
    run: async (ctx) => {
      ctx.closeSpotlight()
      const { useEditorStore } = await import('@site/store/store')
      useEditorStore.getState().openSettings('publishing')
    },
  }),
  defineCommand({
    id: 'scope.settings.preferences',
    titleKey: 'spotlight.scopes.settings.commands.preferences.title',
    subtitleKey: 'spotlight.scopes.settings.commands.preferences.subtitle',
    group: 'settings',
    iconName: 'sliders-horizontal',
    keywords: ['preferences', 'autosave', 'editor', 'behavior'],
    workspaces: ['site'],
    run: async (ctx) => {
      ctx.closeSpotlight()
      const { useEditorStore } = await import('@site/store/store')
      useEditorStore.getState().openSettings('preferences')
    },
  }),
  defineCommand({
    id: 'scope.settings.shortcuts',
    titleKey: 'spotlight.scopes.settings.commands.shortcuts.title',
    subtitleKey: 'spotlight.scopes.settings.commands.shortcuts.subtitle',
    group: 'settings',
    iconName: 'command',
    keywords: ['shortcuts', 'keyboard', 'hotkeys', 'keybindings'],
    workspaces: ['site'],
    run: async (ctx) => {
      ctx.closeSpotlight()
      const { useEditorStore } = await import('@site/store/store')
      useEditorStore.getState().openSettings('shortcuts')
    },
  }),
]

export const settingsScope: Scope = {
  id: 'settings',
  titleKey: 'spotlight.scopes.settings.title',
  placeholderKey: 'spotlight.scopes.settings.placeholder',
  commands: () => SETTINGS_COMMANDS,
}
