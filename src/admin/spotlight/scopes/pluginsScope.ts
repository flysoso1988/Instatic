/**
 * Plugins scope — list installed plugins and their admin pages.
 *
 * Phase 3: wires pluginPagesProvider plus static commands for installing
 * plugins and navigating to the plugins workspace.
 * Phase 4: "Run plugin command…" now pushes the pluginCommands scope instead
 * of navigating away — all registered PluginCommands are listed there.
 */

import type { Scope, Command } from '../types'
import { pluginPagesProvider } from '../providers/pluginPagesProvider'
import { defineCommand } from '../localize'

function getPluginsScopeCommands(): Command[] {
  return [
    defineCommand({
      id: 'plugins.install',
      titleKey: 'spotlight.scopes.plugins.commands.install.title',
      subtitleKey: 'spotlight.scopes.plugins.commands.install.subtitle',
      group: 'plugins',
      iconName: 'download-solid',
      keywords: ['install', 'add', 'plugin', 'package', 'zip'],
      workspaces: ['plugins'],
      run: (ctx) => {
        ctx.closeSpotlight()
        ctx.navigate('/admin/plugins?action=install')
      },
    }),
    defineCommand({
      id: 'plugins.runCommand',
      titleKey: 'spotlight.scopes.plugins.commands.runCommand.title',
      subtitleKey: 'spotlight.scopes.plugins.commands.runCommand.subtitle',
      group: 'plugins',
      iconName: 'play-solid',
      keywords: ['run', 'execute', 'plugin', 'command', 'action'],
      workspaces: ['any'],
      run: (ctx) => {
        ctx.pushScope('pluginCommands')
      },
    }),
  ]
}

export const pluginsScope: Scope = {
  id: 'plugins',
  titleKey: 'spotlight.scopes.plugins.title',
  placeholderKey: 'spotlight.scopes.plugins.placeholder',
  commands: getPluginsScopeCommands,
  providers: [pluginPagesProvider],
}
