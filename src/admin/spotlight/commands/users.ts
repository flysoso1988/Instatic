/**
 * Users / Roles / Audit commands — §4.12 of the Command Spotlight master plan.
 */

import type { Command } from '../types'
import { queuePendingAction } from '../pendingAction'
import { defineCommand } from '../localize'

export function getUsersCommands(): Command[] {
  return [
    // ── Invite user ─────────────────────────────────────────────────────────
    defineCommand({
      id: 'users.invite',
      titleKey: 'spotlight.commands.users.invite.title',
      subtitleKey: 'spotlight.commands.users.invite.subtitle',
      group: 'users',
      iconName: 'plus',
      keywords: ['user', 'invite', 'team', 'member', 'new', 'create', 'add', 'account'],
      workspaces: ['any'],
      capability: 'users.manage',
      run: (ctx) => {
        ctx.navigate('/admin/users?invite')
      },
    }),

    // ── New role ─────────────────────────────────────────────────────────────
    defineCommand({
      id: 'users.newRole',
      titleKey: 'spotlight.commands.users.newRole.title',
      subtitleKey: 'spotlight.commands.users.newRole.subtitle',
      group: 'users',
      iconName: 'cursor-minimal-solid',
      keywords: ['user', 'role', 'permissions', 'capabilities', 'new', 'create', 'add'],
      workspaces: ['any'],
      capability: 'roles.manage',
      run: (ctx) => {
        queuePendingAction('users.newRole')
        ctx.navigate('/admin/users')
      },
    }),
  ]
}
