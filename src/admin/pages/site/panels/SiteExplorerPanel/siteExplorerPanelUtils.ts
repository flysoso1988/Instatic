import type { SiteFile } from '@core/files/schemas'
import type { ExplorerPathChangePlan, SiteExplorerSectionId, StructuralSiteExplorerSectionId } from '@core/page-tree'
import { t as translateNow, type TranslationKey } from '@admin/i18n'
import type { SiteExplorerTreeFolder } from './siteExplorerModel'
import type { SiteExplorerContextTarget } from './siteExplorerPanelTypes'

type FileBucket = 'styles' | 'scripts'

const SECTION_ITEM_LABEL_KEYS: Record<SiteExplorerSectionId, TranslationKey> = {
  pages: 'site.explorer.items.pages',
  templates: 'site.explorer.items.templates',
  components: 'site.explorer.items.components',
  styles: 'site.explorer.items.styles',
  scripts: 'site.explorer.items.scripts',
}

export function fileName(path: string) {
  return path.split('/').pop() ?? path
}

function fileExtension(path: string) {
  const name = fileName(path)
  const index = name.lastIndexOf('.')
  return index >= 0 ? name.slice(index) : ''
}

export function pathFromRenameInput(currentPath: string, value: string) {
  const trimmed = value.trim()
  if (trimmed.includes('/')) return trimmed

  const slash = currentPath.lastIndexOf('/')
  const directory = slash >= 0 ? currentPath.slice(0, slash + 1) : ''
  const extension = fileExtension(currentPath)
  const nextName = extension && !trimmed.endsWith(extension) ? `${trimmed}${extension}` : trimmed
  return `${directory}${nextName}`
}

export function keyboardMenuPosition(element: HTMLElement) {
  const rect = element.getBoundingClientRect()
  return {
    x: rect.left + Math.min(rect.width - 8, 24),
    y: rect.top + Math.min(rect.height - 8, 24),
  }
}

export function groupSiteFiles(files: SiteFile[]) {
  const visible = files.filter((file) => !file.generated || file.ejected)
  return {
    styles: visible.filter((file) => file.type === 'style'),
    scripts: visible.filter((file) => file.type === 'script'),
  } satisfies Record<FileBucket, SiteFile[]>
}

function sectionItemLabel(sectionId: SiteExplorerSectionId, count: number) {
  return translateNow(SECTION_ITEM_LABEL_KEYS[sectionId], { count })
}

export function bulkSelectionLabel(sectionId: SiteExplorerSectionId, count: number) {
  return translateNow('site.explorer.bulk.selected', {
    count,
    items: sectionItemLabel(sectionId, count),
  })
}

export function bulkWrapLabel(sectionId: SiteExplorerSectionId, count: number) {
  return translateNow('site.explorer.bulk.wrap', {
    count,
    items: sectionItemLabel(sectionId, count),
  })
}

export function bulkDeleteLabel(sectionId: SiteExplorerSectionId, count: number) {
  return translateNow('site.explorer.bulk.delete', {
    count,
    items: sectionItemLabel(sectionId, count),
  })
}

export function bulkDeleteConfirmTitle(sectionId: SiteExplorerSectionId, count: number) {
  return translateNow('site.explorer.bulk.deleteTitle', {
    count,
    items: sectionItemLabel(sectionId, count),
  })
}

export function bulkDeleteConfirmLabel(sectionId: SiteExplorerSectionId, count: number) {
  return translateNow('site.explorer.bulk.deleteConfirm', {
    items: sectionItemLabel(sectionId, count),
  })
}

export function bulkDeleteConfirmDescription(sectionId: SiteExplorerSectionId, count: number) {
  if (sectionId === 'components') {
    return translateNow('site.explorer.bulk.deleteComponentsDescription')
  }
  return translateNow('site.explorer.bulk.deleteDescription', {
    items: sectionItemLabel(sectionId, count),
  })
}

export function renameValueForTarget(target: SiteExplorerContextTarget): string {
  if (target.kind === 'page') return target.title
  if (target.kind === 'component') return target.name
  if (target.kind === 'folder') return target.name
  return fileName(target.path)
}

export function folderTarget(sectionId: SiteExplorerSectionId, folder: SiteExplorerTreeFolder): SiteExplorerContextTarget {
  return { kind: 'folder', sectionId, id: folder.id, name: folder.name }
}

export function isStructuralSection(sectionId: SiteExplorerSectionId): sectionId is StructuralSiteExplorerSectionId {
  return sectionId === 'pages' || sectionId === 'styles' || sectionId === 'scripts'
}

export function renamedFolderPath(
  sectionId: StructuralSiteExplorerSectionId,
  currentPath: string,
  nextName: string,
): string {
  const index = currentPath.lastIndexOf('/')
  const parentPath = index === -1 ? '' : currentPath.slice(0, index)
  const segment = nextName
    .trim()
    .toLowerCase()
    .replace(sectionId === 'pages' ? /[^a-z0-9-]+/g : /[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '') || 'new-folder'
  return parentPath ? `${parentPath}/${segment}` : segment
}

/**
 * A structural path plan warrants the confirm dialog only when it has a blocker
 * to explain or actually rewrites/removes page/file paths. Empty-folder
 * operations touch no content paths, so they skip the dialog and apply directly.
 */
export function planNeedsConfirmation(plan: ExplorerPathChangePlan): boolean {
  if (plan.blockers.length > 0) return true
  return plan.kind === 'rewrite' ? plan.changes.length > 0 : plan.deletedItems.length > 0
}
