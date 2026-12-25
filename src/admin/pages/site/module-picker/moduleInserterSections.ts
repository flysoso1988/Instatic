import type { TranslationKey } from '@admin/i18n'
import type { ModuleInserterItem, ModuleInserterSectionId } from './moduleInserterModel'
import type { SectionDefinition } from './ModuleInserterItemButton'
import { AppGridPlusGlyphIcon } from 'pixel-art-icons/icons/app-grid-plus-glyph'
import { BoxStackSolidIcon } from 'pixel-art-icons/icons/box-stack-solid'
import { CalendarSolidIcon } from 'pixel-art-icons/icons/calendar-solid'
import { LayoutSolidIcon } from 'pixel-art-icons/icons/layout-solid'

export const SECTIONS: readonly SectionDefinition[] = [
  {
    id: 'modules',
    labelKey: 'site.modulePicker.sections.modules.label',
    searchKey: 'site.modulePicker.sections.modules.search',
    accent: 'lilac',
    icon: AppGridPlusGlyphIcon,
  },
  {
    id: 'layouts',
    labelKey: 'site.modulePicker.sections.layouts.label',
    searchKey: 'site.modulePicker.sections.layouts.search',
    accent: 'sky',
    icon: LayoutSolidIcon,
  },
  {
    id: 'components',
    labelKey: 'site.modulePicker.sections.components.label',
    searchKey: 'site.modulePicker.sections.components.search',
    accent: 'mint',
    icon: BoxStackSolidIcon,
  },
  {
    id: 'recent',
    labelKey: 'site.modulePicker.sections.recent.label',
    searchKey: 'site.modulePicker.sections.recent.search',
    accent: 'rose',
    icon: CalendarSolidIcon,
  },
]

export const ITEM_KIND_KEYS = {
  module: 'site.modulePicker.item.kinds.module',
  savedLayout: 'site.modulePicker.item.kinds.savedLayout',
  component: 'site.modulePicker.item.kinds.component',
} as const satisfies Record<ModuleInserterItem['kind'], TranslationKey>

export function emptyTitleKeyForSection(section: ModuleInserterSectionId): TranslationKey {
  if (section === 'components') return 'site.modulePicker.empty.componentsTitle'
  if (section === 'recent') return 'site.modulePicker.empty.recentTitle'
  return 'site.modulePicker.empty.defaultTitle'
}

export function emptyDescriptionKeyForSection(section: ModuleInserterSectionId): TranslationKey {
  if (section === 'components') return 'site.modulePicker.empty.componentsDescription'
  if (section === 'recent') return 'site.modulePicker.empty.recentDescription'
  return 'site.modulePicker.empty.defaultDescription'
}
