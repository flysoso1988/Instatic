/**
 * Media workspace commands — §4.10 of the Command Spotlight master plan.
 */

import type { Command } from '../types'
import { queuePendingAction } from '../pendingAction'
import { defineCommand } from '../localize'

export function getMediaCommands(): Command[] {
  return [
    // ── Upload media ────────────────────────────────────────────────────────
    defineCommand({
      id: 'media.upload',
      titleKey: 'spotlight.commands.media.upload.title',
      subtitleKey: 'spotlight.commands.media.upload.subtitle',
      group: 'media',
      iconName: 'image-solid',
      keywords: ['media', 'upload', 'file', 'image', 'video', 'asset', 'new', 'add'],
      workspaces: ['any'],
      capability: 'media.write',
      run: (ctx) => {
        queuePendingAction('media.upload')
        ctx.navigate('/admin/media')
      },
    }),

    // ── New folder ──────────────────────────────────────────────────────────
    defineCommand({
      id: 'media.newFolder',
      titleKey: 'spotlight.commands.media.newFolder.title',
      subtitleKey: 'spotlight.commands.media.newFolder.subtitle',
      group: 'media',
      iconName: 'box-stack-solid',
      keywords: ['media', 'folder', 'directory', 'organize', 'new', 'create', 'add'],
      workspaces: ['any'],
      capability: 'media.write',
      run: (ctx) => {
        queuePendingAction('media.newFolder')
        ctx.navigate('/admin/media')
      },
    }),
  ]
}
