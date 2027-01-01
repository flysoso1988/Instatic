/**
 * Viewport commands — §4.5 of the Command Spotlight master plan.
 *
 * - Switch viewport → pushes 'breakpoints' scope
 */

import type { Command } from '../types'
import { defineCommand } from '../localize'

export function getBreakpointsCommands(): Command[] {
  return [
    // ── Switch viewport ──────────────────────────────────────────────────────
    defineCommand({
      id: 'breakpoints.switch',
      titleKey: 'spotlight.commands.breakpoints.switch.title',
      subtitleKey: 'spotlight.commands.breakpoints.switch.subtitle',
      group: 'editor',
      iconName: 'arrows-horizontal',
      keywords: ['breakpoint', 'switch', 'responsive', 'viewport', 'mobile', 'desktop', 'tablet'],
      workspaces: ['site'],
      capability: 'site.read',
      run: (ctx) => {
        ctx.pushScope('breakpoints')
      },
    }),
  ]
}
