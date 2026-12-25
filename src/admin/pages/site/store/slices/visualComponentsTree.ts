import type { PageNode } from '@core/page-tree'

export function findParentNodeContaining(
  nodes: Record<string, PageNode>,
  childId: string,
): PageNode | undefined {
  for (const pNode of Object.values(nodes)) {
    if (pNode.children.includes(childId)) return pNode
  }
  return undefined
}
