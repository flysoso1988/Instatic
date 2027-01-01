/**
 * Insert fragment command — open the Insert fragment dialog, which inserts a
 * section, page or component exported as a fragment package (`@core/fragments`).
 *
 * Site editor only: a fragment lands in the open document. Capability gate
 * mirrors editor.save: any user who holds at least one site-write capability.
 */

import type { Command } from '../types'
import { SITE_WRITE_CAPABILITIES } from './editor'
import { defineCommand } from '../localize'

export function getFragmentsCommands(): Command[] {
  return [
    defineCommand({
      id: 'editor.insertFragment',
      titleKey: 'spotlight.commands.fragments.insertFragment.title',
      subtitleKey: 'spotlight.commands.fragments.insertFragment.subtitle',
      group: 'editor',
      iconName: 'layout-solid',
      keywords: ['fragment', 'insert', 'section', 'import', 'package', 'zip', 'template'],
      workspaces: ['site'],
      capability: SITE_WRITE_CAPABILITIES,
      run: async (ctx) => {
        ctx.closeSpotlight()
        // Lazy import keeps the editor store out of non-site bundles.
        const { useEditorStore } = await import('@site/store/store')
        useEditorStore.getState().openInsertFragmentModal()
      },
    }),
  ]
}
