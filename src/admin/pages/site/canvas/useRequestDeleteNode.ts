import { getNodeDisplayName } from '@core/page-tree'
import { registry } from '@core/module-engine'
import { t as translateNow } from '@admin/i18n'
import { useConfirmDelete } from '@admin/shared/dialogs/ConfirmDeleteDialog'
import { selectActiveCanvasPage, useEditorStore } from '@site/store/store'

/**
 * The canvas's "delete this layer" request: confirm, then delete and drop the
 * selection. A locked layer cannot be deleted, so no confirm is offered for it.
 */
export function useRequestDeleteNode(): (nodeId: string) => void {
  const confirmDelete = useConfirmDelete()

  return (nodeId) => {
    const state = useEditorStore.getState()
    const page = selectActiveCanvasPage(state)
    if (!page) return
    const node = page.nodes[nodeId]
    if (node?.locked) return
    const definition = node ? registry.get(node.moduleId) : undefined
    const label = node
      ? getNodeDisplayName(node, definition, state.site?.visualComponents)
      : translateNow('site.canvas.deleteNode.thisLayer')
    confirmDelete({
      title: translateNow('site.canvas.deleteNode.title'),
      description: translateNow('site.canvas.deleteNode.description', { label }),
      confirmLabel: translateNow('common.delete'),
      commit: () => {
        const current = useEditorStore.getState()
        current.deleteNode(nodeId)
        if (nodeId === current.selectedNodeId) current.clearSelection()
      },
    })
  }
}
