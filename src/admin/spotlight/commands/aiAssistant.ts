/**
 * AI Assistant commands — §4.14 of the Command Spotlight master plan.
 *
 * Open the AI assistant panel, send a prompt to the AI.
 */

import type { Command } from '../types'
import { defineArg, defineCommand } from '../localize'

export function getAiAssistantCommands(): Command[] {
  return [
    // ── Open AI Assistant ────────────────────────────────────────────────────
    defineCommand({
      id: 'ai.open',
      titleKey: 'spotlight.commands.ai.open.title',
      subtitleKey: 'spotlight.commands.ai.open.subtitle',
      group: 'ai',
      iconName: 'sparkles-solid',
      keywords: ['ai', 'assistant', 'claude', 'open', 'panel', 'agent'],
      workspaces: ['site'],
      capability: 'ai.chat',
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          const { useEditorStore } = await import('@site/store/store')
          useEditorStore.getState().setLeftSidebarPanel('agent')
        } catch (err) {
          console.error('[spotlight] open AI assistant panel failed:', err)
        }
      },
    }),

    // ── Ask AI ───────────────────────────────────────────────────────────────
    defineCommand({
      id: 'ai.ask',
      titleKey: 'spotlight.commands.ai.ask.title',
      subtitleKey: 'spotlight.commands.ai.ask.subtitle',
      group: 'ai',
      iconName: 'ai-box-solid',
      keywords: ['ai', 'ask', 'prompt', 'claude', 'generate', 'agent'],
      workspaces: ['site'],
      capability: 'ai.chat',
      args: [
        defineArg({
          id: 'prompt',
          labelKey: 'spotlight.commands.ai.ask.argLabel',
          placeholderKey: 'spotlight.commands.ai.ask.argPlaceholder',
          type: 'text',
          required: true,
        }),
      ],
      run: async (ctx) => {
        const prompt = ctx.args['prompt']?.trim()
        if (!prompt) return
        try {
          const { useEditorStore } = await import('@site/store/store')
          const store = useEditorStore.getState()
          store.openAgent()
          store.sendAgentMessage([{ kind: 'text', text: prompt }])
        } catch (err) {
          console.error('[spotlight] ask AI failed:', err)
        }
      },
    }),
  ]
}
