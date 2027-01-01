/**
 * Data scope — search data tables via dataProvider.
 *
 * Phase 3: wires the live server-backed data provider plus static commands
 * for creating tables and fields.
 */

import type { Scope, Command } from '../types'
import { dataProvider } from '../providers/dataProvider'
import { defineCommand } from '../localize'

function getDataScopeCommands(): Command[] {
  return [
    defineCommand({
      id: 'data.newTable',
      titleKey: 'spotlight.scopes.data.commands.newTable.title',
      subtitleKey: 'spotlight.scopes.data.commands.newTable.subtitle',
      group: 'data',
      iconName: 'table-solid',
      keywords: ['new', 'create', 'table', 'database'],
      workspaces: ['data'],
      run: (ctx) => {
        ctx.closeSpotlight()
        ctx.navigate('/admin/data?action=newTable')
      },
    }),
    defineCommand({
      id: 'data.newField',
      titleKey: 'spotlight.scopes.data.commands.newField.title',
      subtitleKey: 'spotlight.scopes.data.commands.newField.subtitle',
      group: 'data',
      iconName: 'plus-circle-solid',
      keywords: ['new', 'create', 'field', 'column', 'attribute'],
      workspaces: ['data'],
      run: (ctx) => {
        ctx.closeSpotlight()
        ctx.navigate('/admin/data?action=newField')
      },
    }),
  ]
}

export const dataScope: Scope = {
  id: 'data',
  titleKey: 'spotlight.scopes.data.title',
  placeholderKey: 'spotlight.scopes.data.placeholder',
  commands: getDataScopeCommands,
  providers: [dataProvider],
}
