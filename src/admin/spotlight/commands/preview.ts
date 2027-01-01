/**
 * Preview commands — §4.2 (canvas mode / preview) of the master plan.
 *
 * Toggle preview overlay, switch canvas mode, control zoom.
 * All gated to workspace: ['site'] and capability `site.read` — these are
 * pure viewing affordances against the canvas.
 */

import type { Command } from '../types'
import { defineCommand } from '../localize'

const PREVIEW_CAPABILITY = 'site.read'

export function getPreviewCommands(): Command[] {
  return [
    // ── Toggle preview ───────────────────────────────────────────────────────
    defineCommand({
      id: 'preview.toggle',
      titleKey: 'spotlight.commands.preview.toggle.title',
      subtitleKey: 'spotlight.commands.preview.toggle.subtitle',
      group: 'preview',
      iconName: 'eye-solid',
      keywords: ['preview', 'toggle', 'view', 'live', 'read-only'],
      workspaces: ['site'],
      capability: PREVIEW_CAPABILITY,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          const { useEditorStore } = await import('@site/store/store')
          const store = useEditorStore.getState()
          if (store.previewOpen) {
            store.closePreview()
          } else {
            store.openPreview()
          }
        } catch (err) {
          console.error('[spotlight] togglePreview failed:', err)
        }
      },
    }),

    // ── Select mode ──────────────────────────────────────────────────────────
    defineCommand({
      id: 'preview.modeSelect',
      titleKey: 'spotlight.commands.preview.modeSelect.title',
      subtitleKey: 'spotlight.commands.preview.modeSelect.subtitle',
      group: 'preview',
      iconName: 'pointer-solid',
      keywords: ['mode', 'select', 'pointer', 'cursor', 'canvas'],
      workspaces: ['site'],
      capability: PREVIEW_CAPABILITY,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          const { useEditorStore } = await import('@site/store/store')
          useEditorStore.getState().setCanvasMode('select')
        } catch (err) {
          console.error('[spotlight] setCanvasMode select failed:', err)
        }
      },
    }),

    // ── Pan mode ─────────────────────────────────────────────────────────────
    defineCommand({
      id: 'preview.modePan',
      titleKey: 'spotlight.commands.preview.modePan.title',
      subtitleKey: 'spotlight.commands.preview.modePan.subtitle',
      group: 'preview',
      iconName: 'hand-grab-solid',
      keywords: ['mode', 'pan', 'hand', 'drag', 'canvas', 'scroll'],
      workspaces: ['site'],
      capability: PREVIEW_CAPABILITY,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          const { useEditorStore } = await import('@site/store/store')
          useEditorStore.getState().setCanvasMode('pan')
        } catch (err) {
          console.error('[spotlight] setCanvasMode pan failed:', err)
        }
      },
    }),

    // ── Zoom in ──────────────────────────────────────────────────────────────
    defineCommand({
      id: 'preview.zoomIn',
      titleKey: 'spotlight.commands.preview.zoomIn.title',
      subtitleKey: 'spotlight.commands.preview.zoomIn.subtitle',
      group: 'preview',
      iconName: 'plus',
      keywords: ['zoom', 'in', 'enlarge', 'magnify', 'canvas'],
      workspaces: ['site'],
      capability: PREVIEW_CAPABILITY,
      keepOpenAfterRun: false,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          const { useEditorStore } = await import('@site/store/store')
          useEditorStore.getState().zoomIn()
        } catch (err) {
          console.error('[spotlight] zoomIn failed:', err)
        }
      },
    }),

    // ── Zoom out ─────────────────────────────────────────────────────────────
    defineCommand({
      id: 'preview.zoomOut',
      titleKey: 'spotlight.commands.preview.zoomOut.title',
      subtitleKey: 'spotlight.commands.preview.zoomOut.subtitle',
      group: 'preview',
      iconName: 'proportions-solid',
      keywords: ['zoom', 'out', 'shrink', 'canvas'],
      workspaces: ['site'],
      capability: PREVIEW_CAPABILITY,
      keepOpenAfterRun: false,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          const { useEditorStore } = await import('@site/store/store')
          useEditorStore.getState().zoomOut()
        } catch (err) {
          console.error('[spotlight] zoomOut failed:', err)
        }
      },
    }),

    // ── Reset zoom ───────────────────────────────────────────────────────────
    defineCommand({
      id: 'preview.zoomReset',
      titleKey: 'spotlight.commands.preview.zoomReset.title',
      subtitleKey: 'spotlight.commands.preview.zoomReset.subtitle',
      group: 'preview',
      iconName: 'laptop-solid',
      keywords: ['zoom', 'reset', '100%', 'actual size', 'canvas'],
      workspaces: ['site'],
      capability: PREVIEW_CAPABILITY,
      keepOpenAfterRun: false,
      run: async (ctx) => {
        ctx.closeSpotlight()
        try {
          const { useEditorStore } = await import('@site/store/store')
          useEditorStore.getState().setZoom(1)
        } catch (err) {
          console.error('[spotlight] setZoom reset failed:', err)
        }
      },
    }),
  ]
}
