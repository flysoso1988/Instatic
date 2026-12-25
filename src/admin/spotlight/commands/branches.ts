/**
 * Branch commands — switch, create, manage. Available on every workspace:
 * the active branch is a property of the tab, not of a section.
 *
 * Switching to a specific branch by name is a provider (`branchesProvider`)
 * so typing a branch name in the root palette finds it directly.
 */
import { MAIN_BRANCH_ID } from '@core/branches'
import { isOnMainBranch, switchBranch, useBranchStore } from '@admin/state/branchStore'
import type { Command } from '../types'
import { defineCommand } from '../localize'

export function getBranchesCommands(): Command[] {
  return [
    defineCommand({
      id: 'branches.switch',
      titleKey: 'spotlight.commands.branches.switch.title',
      subtitleKey: 'spotlight.commands.branches.switch.subtitle',
      group: 'branches',
      iconName: 'git-branch-solid',
      keywords: ['branch', 'switch', 'checkout', 'workspace'],
      workspaces: ['any'],
      capability: 'site.read',
      run: (ctx) => {
        ctx.closeSpotlight()
        useBranchStore.getState().openSwitcher('list')
      },
    }),
    defineCommand({
      id: 'branches.create',
      titleKey: 'spotlight.commands.branches.create.title',
      subtitleKey: 'spotlight.commands.branches.create.subtitle',
      group: 'branches',
      iconName: 'git-branch-solid',
      keywords: ['branch', 'create', 'new', 'fork'],
      workspaces: ['any'],
      capability: 'site.branches.create',
      run: (ctx) => {
        ctx.closeSpotlight()
        useBranchStore.getState().openSwitcher('create')
      },
    }),
    defineCommand({
      id: 'branches.switchMain',
      titleKey: 'spotlight.commands.branches.switchMain.title',
      subtitleKey: 'spotlight.commands.branches.switchMain.subtitle',
      group: 'branches',
      iconName: 'circle-dot-solid',
      keywords: ['branch', 'main', 'live', 'switch'],
      workspaces: ['any'],
      capability: 'site.read',
      available: () => !isOnMainBranch(),
      run: (ctx) => {
        ctx.closeSpotlight()
        switchBranch(MAIN_BRANCH_ID)
      },
    }),
    defineCommand({
      id: 'branches.manage',
      titleKey: 'spotlight.commands.branches.manage.title',
      subtitleKey: 'spotlight.commands.branches.manage.subtitle',
      group: 'branches',
      iconName: 'edit-solid',
      keywords: ['branch', 'manage', 'rename', 'delete'],
      workspaces: ['any'],
      // Creators rename and delete their own branches from the same dialog;
      // the server and the dialog's rows keep them off everyone else's.
      capability: 'site.branches.create',
      run: (ctx) => {
        ctx.closeSpotlight()
        useBranchStore.getState().openManage()
      },
    }),
  ]
}
