/**
 * Content scope — search content documents (data rows) via contentProvider.
 *
 * Phase 3: wires the live server-backed content provider plus static commands
 * for creating/managing content.
 */

import type { Scope, Command } from '../types'
import { contentProvider } from '../providers/contentProvider'
import { defineCommand } from '../localize'

function getContentScopeCommands(): Command[] {
  return [
    defineCommand({
      id: 'content.newDocument',
      titleKey: 'spotlight.scopes.content.commands.newDocument.title',
      subtitleKey: 'spotlight.scopes.content.commands.newDocument.subtitle',
      group: 'content',
      iconName: 'file-plus-solid',
      keywords: ['new', 'create', 'document', 'content', 'entry'],
      workspaces: ['content'],
      run: (ctx) => {
        ctx.closeSpotlight()
        // The content page listens for this URL param to auto-create a row.
        ctx.navigate('/admin/content?action=new')
      },
    }),
    defineCommand({
      id: 'content.createCollection',
      titleKey: 'spotlight.scopes.content.commands.createCollection.title',
      subtitleKey: 'spotlight.scopes.content.commands.createCollection.subtitle',
      group: 'content',
      iconName: 'folder-solid',
      keywords: ['new', 'create', 'collection', 'table', 'post type'],
      workspaces: ['content'],
      run: (ctx) => {
        ctx.closeSpotlight()
        ctx.navigate('/admin/content?action=createCollection')
      },
    }),
    defineCommand({
      id: 'content.openMedia',
      titleKey: 'spotlight.scopes.content.commands.openMedia.title',
      subtitleKey: 'spotlight.scopes.content.commands.openMedia.subtitle',
      group: 'content',
      iconName: 'image-solid',
      keywords: ['media', 'image', 'file', 'asset', 'picker'],
      workspaces: ['content'],
      run: (ctx) => {
        ctx.closeSpotlight()
        ctx.navigate('/admin/content?action=media')
      },
    }),
  ]
}

export const contentScope: Scope = {
  id: 'content',
  titleKey: 'spotlight.scopes.content.title',
  placeholderKey: 'spotlight.scopes.content.placeholder',
  commands: getContentScopeCommands,
  providers: [contentProvider],
}
