/**
 * Data workspace commands — §4.9 of the Command Spotlight master plan.
 */

import type { Command } from '../types'
import { queuePendingAction } from '../pendingAction'
import { defineCommand } from '../localize'

export function getDataCommands(): Command[] {
  return [
    // ── New data table ──────────────────────────────────────────────────────
    defineCommand({
      id: 'data.newTable',
      titleKey: 'spotlight.commands.data.newTable.title',
      subtitleKey: 'spotlight.commands.data.newTable.subtitle',
      group: 'data',
      iconName: 'database-solid',
      keywords: ['data', 'table', 'database', 'schema', 'new', 'create', 'add'],
      workspaces: ['any'],
      // Creating a data table always creates a CUSTOM table, gated by
      // `data.custom.tables.manage` (system tables are seeded, never created).
      capability: 'data.custom.tables.manage',
      run: (ctx) => {
        queuePendingAction('data.newTable')
        ctx.navigate('/admin/data')
      },
    }),
  ]
}
