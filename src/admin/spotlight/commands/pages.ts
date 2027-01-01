/**
 * Pages commands — §4.3 of the Command Spotlight master plan.
 *
 * - Switch to page      → pushes 'pages' scope (lets user pick any page)
 * - New page            → arg: title (available from any workspace)
 * - Rename current page → arg: title
 * - Duplicate current page → arg: title (copy name)
 * - Delete current page → destructive
 */

import type { Command } from '../types'
import { queuePendingAction } from '../pendingAction'
import { defineArg, defineCommand } from '../localize'

export function getPagesCommands(): Command[] {
  return [
    // ── Switch to page ───────────────────────────────────────────────────────
    defineCommand({
      id: 'pages.switchPage',
      titleKey: 'spotlight.commands.pages.switchPage.title',
      subtitleKey: 'spotlight.commands.pages.switchPage.subtitle',
      group: 'pages',
      iconName: 'file-text-solid',
      keywords: ['page', 'switch', 'navigate', 'go', 'open'],
      workspaces: ['site'],
      capability: 'site.read',
      run: (ctx) => {
        ctx.pushScope('pages')
      },
    }),

    // ── New page ─────────────────────────────────────────────────────────────
    // Available everywhere. When the user is already on the site workspace
    // and the editor store has hydrated, we run `addPage` directly. When
    // they're on a different workspace (Content, Account, …) we queue a
    // pending action and navigate — SitePage's pending-action consumer
    // runs `addPage` on mount once the site has loaded.
    defineCommand({
      id: 'pages.newPage',
      titleKey: 'spotlight.commands.pages.newPage.title',
      subtitleKey: 'spotlight.commands.pages.newPage.subtitle',
      group: 'pages',
      iconName: 'file-plus-solid',
      keywords: ['page', 'add', 'new', 'create'],
      workspaces: ['any'],
      capability: 'pages.edit',
      args: [
        defineArg({
          id: 'title',
          labelKey: 'spotlight.commands.pages.newPage.argLabel',
          placeholderKey: 'spotlight.commands.pages.newPage.argPlaceholder',
          type: 'text',
          required: true,
        }),
      ],
      run: async (ctx) => {
        const title = ctx.args['title']?.trim()
        if (!title) return

        if (ctx.workspace === 'site') {
          try {
            const { useEditorStore } = await import('@site/store/store')
            const store = useEditorStore.getState()
            if (store.site) {
              store.addPage(title)
              return
            }
          } catch (err) {
            console.error('[spotlight] addPage failed:', err)
          }
        }

        // Cross-workspace: queue + navigate. SitePage executes on mount.
        queuePendingAction('site.newPage', { title })
        ctx.navigate('/admin/site')
      },
    }),

    // ── Rename current page ──────────────────────────────────────────────────
    defineCommand({
      id: 'pages.renamePage',
      titleKey: 'spotlight.commands.pages.renamePage.title',
      subtitleKey: 'spotlight.commands.pages.renamePage.subtitle',
      group: 'pages',
      iconName: 'edit-solid',
      keywords: ['page', 'rename', 'title', 'slug'],
      workspaces: ['site'],
      capability: 'pages.edit',
      when: (ctx) => Boolean(ctx.editor?.activePageId),
      args: [
        defineArg({
          id: 'title',
          labelKey: 'spotlight.commands.pages.renamePage.argLabel',
          placeholderKey: 'spotlight.commands.pages.renamePage.argPlaceholder',
          type: 'text',
          required: true,
        }),
      ],
      run: async (ctx) => {
        const title = ctx.args['title']?.trim()
        if (!title) return
        const pageId = ctx.editor?.activePageId
        if (!pageId) return
        try {
          const { useEditorStore } = await import('@site/store/store')
          useEditorStore.getState().renamePage(pageId, title)
        } catch (err) {
          console.error('[spotlight] renamePage failed:', err)
        }
      },
    }),

    // ── Duplicate current page ───────────────────────────────────────────────
    defineCommand({
      id: 'pages.duplicatePage',
      titleKey: 'spotlight.commands.pages.duplicatePage.title',
      subtitleKey: 'spotlight.commands.pages.duplicatePage.subtitle',
      group: 'pages',
      iconName: 'copy-solid',
      keywords: ['page', 'duplicate', 'copy', 'clone'],
      workspaces: ['site'],
      capability: 'pages.edit',
      when: (ctx) => Boolean(ctx.editor?.activePageId),
      args: [
        defineArg({
          id: 'title',
          labelKey: 'spotlight.commands.pages.duplicatePage.argLabel',
          placeholderKey: 'spotlight.commands.pages.duplicatePage.argPlaceholder',
          type: 'text',
          required: true,
        }),
      ],
      run: async (ctx) => {
        const title = ctx.args['title']?.trim()
        if (!title) return
        const pageId = ctx.editor?.activePageId
        if (!pageId) return
        try {
          const { useEditorStore } = await import('@site/store/store')
          useEditorStore.getState().duplicatePage(pageId, title)
        } catch (err) {
          console.error('[spotlight] duplicatePage failed:', err)
        }
      },
    }),

    // ── Delete current page ──────────────────────────────────────────────────
    defineCommand({
      id: 'pages.deletePage',
      titleKey: 'spotlight.commands.pages.deletePage.title',
      subtitleKey: 'spotlight.commands.pages.deletePage.subtitle',
      group: 'pages',
      iconName: 'trash-solid',
      keywords: ['page', 'delete', 'remove', 'destroy'],
      workspaces: ['site'],
      capability: 'pages.edit',
      when: (ctx) => Boolean(ctx.editor?.activePageId),
      destructive: true,
      run: async (ctx) => {
        const pageId = ctx.editor?.activePageId
        if (!pageId) return
        try {
          const { useEditorStore } = await import('@site/store/store')
          useEditorStore.getState().deletePage(pageId)
        } catch (err) {
          console.error('[spotlight] deletePage failed:', err)
        }
      },
    }),
  ]
}
