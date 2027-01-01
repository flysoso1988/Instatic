/**
 * Editorial content for the Dependencies home view: packages worth suggesting
 * for a site, and the category shortcuts.
 *
 * Both are npm-specific — the names are npm's, and the category queries use
 * npm's `keywords:` search syntax — so the home view only shows them when the
 * registry profile says the server is pointed at public npm.
 *
 * The blurbs are ours on purpose. Reading them from the registry would mean
 * one search request per tile on every panel open, which is eight parallel
 * calls to npm's most rate-limited endpoint for text that never changes.
 */
import type { RailAccent } from '@ui/railAccent'
import type { IconComponent } from 'pixel-art-icons/types'
import type { TranslationKey } from '@admin/i18n'
import { ZapSolidIcon } from 'pixel-art-icons/icons/zap-solid'
import { BoxSolidIcon } from 'pixel-art-icons/icons/box-solid'
import { ArrowsHorizontalIcon } from 'pixel-art-icons/icons/arrows-horizontal'
import { ArrowsVerticalIcon } from 'pixel-art-icons/icons/arrows-vertical'
import { ListBoxSolidIcon } from 'pixel-art-icons/icons/list-box-solid'
import { ChartSolidIcon } from 'pixel-art-icons/icons/chart-solid'
import { StarSolidIcon } from 'pixel-art-icons/icons/star-solid'
import { CalendarSolidIcon } from 'pixel-art-icons/icons/calendar-solid'

interface CuratedPackage {
  name: string
  blurb: TranslationKey
}

export const CURATED_PACKAGES: readonly CuratedPackage[] = [
  { name: 'three', blurb: 'site.dependencies.curated.three' },
  { name: 'gsap', blurb: 'site.dependencies.curated.gsap' },
  { name: 'swiper', blurb: 'site.dependencies.curated.swiper' },
  { name: 'lenis', blurb: 'site.dependencies.curated.lenis' },
  { name: 'dayjs', blurb: 'site.dependencies.curated.dayjs' },
  { name: 'motion', blurb: 'site.dependencies.curated.motion' },
  { name: 'lit', blurb: 'site.dependencies.curated.lit' },
  { name: 'alpinejs', blurb: 'site.dependencies.curated.alpinejs' },
]

interface RegistryCategory {
  label: TranslationKey
  query: string
  icon: IconComponent
  accent: RailAccent
}

export const CATEGORIES: readonly RegistryCategory[] = [
  { label: 'site.dependencies.categories.animation', query: 'keywords:animation', icon: ZapSolidIcon, accent: 'gold' },
  { label: 'site.dependencies.categories.webgl', query: 'keywords:webgl', icon: BoxSolidIcon, accent: 'sky' },
  { label: 'site.dependencies.categories.sliders', query: 'keywords:carousel', icon: ArrowsHorizontalIcon, accent: 'peach' },
  { label: 'site.dependencies.categories.scroll', query: 'keywords:scroll', icon: ArrowsVerticalIcon, accent: 'mint' },
  { label: 'site.dependencies.categories.forms', query: 'keywords:form validation', icon: ListBoxSolidIcon, accent: 'lilac' },
  { label: 'site.dependencies.categories.charts', query: 'keywords:chart', icon: ChartSolidIcon, accent: 'lime' },
  { label: 'site.dependencies.categories.icons', query: 'keywords:icons', icon: StarSolidIcon, accent: 'rose' },
  { label: 'site.dependencies.categories.dates', query: 'keywords:date', icon: CalendarSolidIcon, accent: 'cyan' },
]
