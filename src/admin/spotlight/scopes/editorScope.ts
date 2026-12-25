/**
 * Editor scope — context for editor-specific commands (Phase 2).
 * Stub: full implementation in Phase 2 with layers/breakpoints sub-scopes.
 */

import type { Scope } from '../types'

export const editorScope: Scope = {
  id: 'editor',
  titleKey: 'spotlight.scopes.editor.title',
  placeholderKey: 'spotlight.scopes.editor.placeholder',
  commands: () => [],  // Phase 2
}
