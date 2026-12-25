/**
 * Navigation commands — §4.1 of the Command Spotlight master plan.
 *
 * Commands that navigate between admin workspaces.
 * Each command declares the capability(ies) required to reach the target
 * workspace; the palette's `filterCommands` hides any whose user lacks them.
 * The lists mirror the predicates in `canAccessWorkspace` (access.ts) — keep
 * them in sync if a workspace's gate changes.
 */

import type { Command } from '../types'
import { defineCommand } from '../localize'

/** Mirrors `canAccessContent` in access.ts. */
const CONTENT_ACCESS_CAPABILITIES = [
  'content.create',
  'content.edit.own',
  'content.edit.any',
  'content.publish.own',
  'content.publish.any',
  'content.manage',
] as const

/** Mirrors `canAccessUsersWorkspace` in access.ts. */
const USERS_ACCESS_CAPABILITIES = [
  'users.manage',
  'members.read',
  'members.manage',
  'roles.manage',
  'audit.read',
] as const

/** Mirrors `canAccessDataWorkspace` in access.ts (any `data.*` table read/manage or `content.*`). */
const DATA_WORKSPACE_CAPABILITIES = [
  'data.custom.tables.read',
  'data.custom.tables.manage',
  'data.system.tables.read',
  'data.system.tables.manage',
  ...CONTENT_ACCESS_CAPABILITIES,
] as const

/** Mirrors `canAccessPluginsWorkspace` in access.ts. */
const PLUGINS_ACCESS_CAPABILITIES = [
  'plugins.read',
  'plugins.configure',
  'plugins.install',
  'plugins.lifecycle',
] as const

/** Mirrors `canAccessAiWorkspace` in access.ts. */
const AI_ACCESS_CAPABILITIES = [
  'ai.providers.manage',
  'ai.audit.read',
] as const

export function getNavigationCommands(): Command[] {
  return [
    defineCommand({
      id: 'navigation.goToSite',
      titleKey: 'spotlight.commands.navigation.goToSite.title',
      subtitleKey: 'spotlight.commands.navigation.goToSite.subtitle',
      group: 'navigation',
      iconName: 'layout-solid',
      keywords: ['site', 'editor', 'pages', 'builder', 'visual'],
      workspaces: ['any'],
      capability: 'site.read',
      run: (ctx) => {
        ctx.navigate('/admin/site')
        ctx.closeSpotlight()
      },
    }),
    defineCommand({
      id: 'navigation.goToContent',
      titleKey: 'spotlight.commands.navigation.goToContent.title',
      subtitleKey: 'spotlight.commands.navigation.goToContent.subtitle',
      group: 'navigation',
      iconName: 'file-text-solid',
      keywords: ['content', 'documents', 'articles', 'cms'],
      workspaces: ['any'],
      capability: CONTENT_ACCESS_CAPABILITIES,
      run: (ctx) => {
        ctx.navigate('/admin/content')
        ctx.closeSpotlight()
      },
    }),
    defineCommand({
      id: 'navigation.goToData',
      titleKey: 'spotlight.commands.navigation.goToData.title',
      subtitleKey: 'spotlight.commands.navigation.goToData.subtitle',
      group: 'navigation',
      iconName: 'database-solid',
      keywords: ['data', 'tables', 'fields', 'database', 'structured'],
      workspaces: ['any'],
      capability: DATA_WORKSPACE_CAPABILITIES,
      run: (ctx) => {
        ctx.navigate('/admin/data')
        ctx.closeSpotlight()
      },
    }),
    defineCommand({
      id: 'navigation.goToMedia',
      titleKey: 'spotlight.commands.navigation.goToMedia.title',
      subtitleKey: 'spotlight.commands.navigation.goToMedia.subtitle',
      group: 'navigation',
      iconName: 'image-solid',
      keywords: ['media', 'files', 'images', 'uploads', 'assets'],
      workspaces: ['any'],
      capability: 'media.read',
      run: (ctx) => {
        ctx.navigate('/admin/media')
        ctx.closeSpotlight()
      },
    }),
    defineCommand({
      id: 'navigation.goToPlugins',
      titleKey: 'spotlight.commands.navigation.goToPlugins.title',
      subtitleKey: 'spotlight.commands.navigation.goToPlugins.subtitle',
      group: 'navigation',
      iconName: 'package-solid',
      keywords: ['plugins', 'extensions', 'addons', 'install'],
      workspaces: ['any'],
      capability: PLUGINS_ACCESS_CAPABILITIES,
      run: (ctx) => {
        ctx.navigate('/admin/plugins')
        ctx.closeSpotlight()
      },
    }),
    defineCommand({
      id: 'navigation.goToAi',
      titleKey: 'spotlight.commands.navigation.goToAi.title',
      subtitleKey: 'spotlight.commands.navigation.goToAi.subtitle',
      group: 'navigation',
      iconName: 'ai-box-solid',
      keywords: ['ai', 'models', 'providers', 'openai', 'anthropic', 'ollama', 'mcp'],
      workspaces: ['any'],
      capability: AI_ACCESS_CAPABILITIES,
      run: (ctx) => {
        ctx.navigate('/admin/ai')
        ctx.closeSpotlight()
      },
    }),
    defineCommand({
      id: 'navigation.goToEmail',
      titleKey: 'spotlight.commands.navigation.goToEmail.title',
      subtitleKey: 'spotlight.commands.navigation.goToEmail.subtitle',
      group: 'navigation',
      iconName: 'mail-solid',
      keywords: ['email', 'mail', 'smtp', 'ses', 'templates', 'sender', 'delivery'],
      workspaces: ['any'],
      capability: 'mail.manage',
      run: (ctx) => {
        ctx.navigate('/admin/email')
        ctx.closeSpotlight()
      },
    }),
    defineCommand({
      id: 'navigation.goToUsers',
      titleKey: 'spotlight.commands.navigation.goToUsers.title',
      subtitleKey: 'spotlight.commands.navigation.goToUsers.subtitle',
      group: 'navigation',
      iconName: 'cursor-minimal-solid',
      keywords: ['users', 'roles', 'team', 'members', 'permissions', 'audit'],
      workspaces: ['any'],
      capability: USERS_ACCESS_CAPABILITIES,
      run: (ctx) => {
        ctx.navigate('/admin/users')
        ctx.closeSpotlight()
      },
    }),
    defineCommand({
      // Account is reachable by every authenticated user. No capability gate —
      // the surrounding admin route is itself behind a session, so simply not
      // declaring `capability` here matches `canAccessWorkspace('account')`'s
      // `user !== null` check.
      id: 'navigation.goToAccount',
      titleKey: 'spotlight.commands.navigation.goToAccount.title',
      subtitleKey: 'spotlight.commands.navigation.goToAccount.subtitle',
      group: 'navigation',
      iconName: 'settings-cog-solid',
      keywords: ['account', 'profile', 'security', 'password', 'mfa', 'sessions'],
      workspaces: ['any'],
      run: (ctx) => {
        ctx.navigate('/admin/account')
        ctx.closeSpotlight()
      },
    }),
  ]
}
