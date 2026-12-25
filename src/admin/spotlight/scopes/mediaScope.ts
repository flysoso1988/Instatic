/**
 * Media scope — search media files via mediaProvider.
 *
 * Phase 3: wires the live server-backed media provider plus static commands
 * for uploading files and creating folders.
 */

import type { Scope, Command } from '../types'
import { mediaProvider } from '../providers/mediaProvider'
import { defineArg, defineCommand } from '../localize'

function getMediaScopeCommands(): Command[] {
  return [
    defineCommand({
      id: 'media.uploadFile',
      titleKey: 'spotlight.scopes.media.commands.uploadFile.title',
      subtitleKey: 'spotlight.scopes.media.commands.uploadFile.subtitle',
      group: 'media',
      iconName: 'upload-solid',
      keywords: ['upload', 'file', 'image', 'video', 'media', 'add'],
      workspaces: ['media'],
      run: (ctx) => {
        ctx.closeSpotlight()
        ctx.navigate('/admin/media?action=upload')
      },
    }),
    defineCommand({
      id: 'media.newFolder',
      titleKey: 'spotlight.scopes.media.commands.newFolder.title',
      subtitleKey: 'spotlight.scopes.media.commands.newFolder.subtitle',
      group: 'media',
      iconName: 'folder-solid',
      keywords: ['new', 'create', 'folder', 'directory', 'organize'],
      workspaces: ['media'],
      args: [
        defineArg({
          id: 'name',
          labelKey: 'spotlight.scopes.media.commands.newFolder.argLabel',
          placeholderKey: 'spotlight.scopes.media.commands.newFolder.argPlaceholder',
          type: 'text',
          required: true,
        }),
      ],
      run: (ctx) => {
        ctx.closeSpotlight()
        const name = ctx.args['name']
        if (name) {
          ctx.navigate(`/admin/media?action=newFolder&name=${encodeURIComponent(name)}`)
        } else {
          ctx.navigate('/admin/media?action=newFolder')
        }
      },
    }),
  ]
}

export const mediaScope: Scope = {
  id: 'media',
  titleKey: 'spotlight.scopes.media.title',
  placeholderKey: 'spotlight.scopes.media.placeholder',
  commands: getMediaScopeCommands,
  providers: [mediaProvider],
}
