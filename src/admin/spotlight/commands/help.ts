/**
 * Help commands — §4.15 of the Command Spotlight master plan.
 *
 * - Show keyboard shortcuts
 * - Open documentation
 * - Report an issue
 * - About Instatic
 * - Copy environment info (for bug reports)
 */

import type { Command } from '../types'
import { defineCommand } from '../localize'

export function getHelpCommands(): Command[] {
  return [
    defineCommand({
      id: 'help.shortcuts',
      titleKey: 'spotlight.commands.help.shortcuts.title',
      subtitleKey: 'spotlight.commands.help.shortcuts.subtitle',
      group: 'help',
      iconName: 'command',
      keywords: ['shortcuts', 'keyboard', 'hotkeys', 'keybindings', 'help', 'cheatsheet'],
      workspaces: ['site'],
      run: async (ctx) => {
        ctx.closeSpotlight()
        const { useEditorStore } = await import('@site/store/store')
        useEditorStore.getState().openSettings('shortcuts')
      },
    }),

    defineCommand({
      id: 'help.documentation',
      titleKey: 'spotlight.commands.help.documentation.title',
      subtitleKey: 'spotlight.commands.help.documentation.subtitle',
      group: 'help',
      iconName: 'book-open-solid',
      keywords: ['docs', 'documentation', 'help', 'guide', 'reference'],
      workspaces: ['any'],
      run: (ctx) => {
        ctx.closeSpotlight()
        window.open('https://github.com/corebunch/instatic/blob/main/docs/', '_blank', 'noopener,noreferrer')
      },
    }),

    defineCommand({
      id: 'help.reportIssue',
      titleKey: 'spotlight.commands.help.reportIssue.title',
      subtitleKey: 'spotlight.commands.help.reportIssue.subtitle',
      group: 'help',
      iconName: 'circle-alert-solid',
      keywords: ['report', 'issue', 'bug', 'feedback', 'github'],
      workspaces: ['any'],
      run: (ctx) => {
        ctx.closeSpotlight()
        window.open('https://github.com/corebunch/instatic/issues/new', '_blank', 'noopener,noreferrer')
      },
    }),

    defineCommand({
      id: 'help.about',
      titleKey: 'spotlight.commands.help.about.title',
      subtitleKey: 'spotlight.commands.help.about.subtitle',
      group: 'help',
      iconName: 'book-open-solid',
      keywords: ['about', 'version', 'license', 'info'],
      workspaces: ['any'],
      run: (ctx) => {
        ctx.closeSpotlight()
        // Navigate to About section in settings when available, else open docs
        window.open('https://github.com/corebunch/instatic', '_blank', 'noopener,noreferrer')
      },
    }),

    defineCommand({
      id: 'help.copyEnvInfo',
      titleKey: 'spotlight.commands.help.copyEnvInfo.title',
      subtitleKey: 'spotlight.commands.help.copyEnvInfo.subtitle',
      group: 'help',
      iconName: 'copy-solid',
      keywords: ['copy', 'environment', 'info', 'debug', 'browser', 'version', 'bug report'],
      workspaces: ['any'],
      run: (ctx) => {
        ctx.closeSpotlight()
        const info = [
          `Instatic`,
          `Browser: ${navigator.userAgent}`,
          `Platform: ${navigator.platform}`,
          `URL: ${window.location.href}`,
          `Date: ${new Date().toISOString()}`,
        ].join('\n')
        navigator.clipboard?.writeText(info).catch((_err) => {
          // Clipboard API may be unavailable in non-secure contexts; silently ignore.
        })
      },
    }),
  ]
}
