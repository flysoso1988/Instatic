/**
 * Account commands — §4.13 of the Command Spotlight master plan.
 *
 * Sign out (destructive), navigate to account settings sections.
 */

import { logoutCms } from '@core/persistence'
import type { Command } from '../types'
import { defineCommand } from '../localize'

export function getAccountCommands(): Command[] {
  return [
    defineCommand({
      id: 'account.profile',
      titleKey: 'spotlight.commands.account.profile.title',
      subtitleKey: 'spotlight.commands.account.profile.subtitle',
      group: 'account',
      iconName: 'cursor-minimal-solid',
      keywords: ['account', 'profile', 'edit', 'name', 'email', 'avatar'],
      workspaces: ['any'],
      run: (ctx) => {
        ctx.closeSpotlight()
        ctx.navigate('/admin/account')
      },
    }),

    defineCommand({
      id: 'account.signOut',
      titleKey: 'spotlight.commands.account.signOut.title',
      subtitleKey: 'spotlight.commands.account.signOut.subtitle',
      group: 'account',
      iconName: 'power-off',
      keywords: ['sign out', 'logout', 'log out', 'session', 'exit'],
      workspaces: ['any'],
      destructive: true,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          await logoutCms()
          window.location.assign('/admin')
        } catch (err) {
          console.error('[spotlight] sign out failed:', err)
        }
      },
    }),
  ]
}
