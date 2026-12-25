import type { ImportPlan } from '@core/siteImport'
import type { TranslationKey } from '@admin/i18n'

interface RuleGroup {
  source: string
  label: string
  indices: number[]
}

interface MediaGroup {
  labelKey: TranslationKey
  sourcePaths: string[]
}

interface SkippedItem {
  label: string
  reasonKey: TranslationKey
  kind: string
}

/** Group style-rule indices by their source stylesheet, preserving first-seen order. */
export function buildRuleGroups(plan: ImportPlan): RuleGroup[] {
  const order: string[] = []
  const bySource = new Map<string, number[]>()
  plan.styleRuleSources.forEach((src, i) => {
    let bucket = bySource.get(src)
    if (!bucket) {
      bucket = []
      bySource.set(src, bucket)
      order.push(src)
    }
    bucket.push(i)
  })
  return order.map((source) => ({ source, label: basename(source), indices: bySource.get(source) ?? [] }))
}

type MediaKind = 'images' | 'svg' | 'gif' | 'video' | 'other'

const MEDIA_ORDER: MediaKind[] = ['images', 'svg', 'gif', 'video', 'other']

const MEDIA_LABEL_KEYS: Record<MediaKind, TranslationKey> = {
  images: 'site.import.analyze.mediaKinds.images',
  svg: 'site.import.analyze.mediaKinds.svg',
  gif: 'site.import.analyze.mediaKinds.gif',
  video: 'site.import.analyze.mediaKinds.video',
  other: 'site.import.analyze.mediaKinds.other',
}

/** Bucket assets into display groups by MIME type. */
export function buildMediaGroups(plan: ImportPlan): MediaGroup[] {
  const byKind = new Map<MediaKind, string[]>()
  for (const a of plan.assets) {
    const kind = mediaKind(a.mimeType)
    const bucket = byKind.get(kind)
    if (bucket) bucket.push(a.sourcePath)
    else byKind.set(kind, [a.sourcePath])
  }
  const groups: MediaGroup[] = []
  for (const kind of MEDIA_ORDER) {
    const sourcePaths = byKind.get(kind)
    if (sourcePaths) groups.push({ labelKey: MEDIA_LABEL_KEYS[kind], sourcePaths })
  }
  return groups
}

/** Items that could not be imported — surfaced under the "Can't import" entry. */
export function buildSkippedList(plan: ImportPlan): SkippedItem[] {
  return plan.droppedAtRules.map((src) => ({
    label: src.length > 72 ? `${src.slice(0, 72)}…` : src,
    reasonKey: 'site.import.analyze.skippedReasonAtRule',
    kind: 'at-rule',
  }))
}

/** Count style rules whose source stylesheet is linked by the given page. */
export function pageRuleCount(plan: ImportPlan, linkedCssPaths: string[]): number {
  const linked = new Set(linkedCssPaths)
  let n = 0
  for (const src of plan.styleRuleSources) if (linked.has(src)) n++
  return n
}

/** The selector text shown for a style rule (the emitted selector, falling back to its name). */
export function ruleText(plan: ImportPlan, index: number): string {
  const rule = plan.styleRules[index]
  if (rule.selector) return rule.selector
  return rule.kind === 'class' ? `.${rule.name}` : rule.name
}

export function styleRuleKey(plan: ImportPlan, index: number): string {
  const rule = plan.styleRules[index]
  const styleSignature = Object.entries(rule.styles)
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(([property, value]) => `${property}:${String(value)}`)
    .join(';')
  return `${plan.styleRuleSources[index]}::${rule.kind}::${rule.selector ?? ''}::${rule.name}::${styleSignature}`
}

export function skippedItemKey(item: SkippedItem): string {
  return `${item.kind}::${item.label}::${item.reasonKey}`
}

/** Basename of a FileMap key, annotating synthetic inline-`<style>` sources. */
export function basename(path: string): string {
  const real = path.split('::')[0]
  const base = real.split('/').pop() || real
  return path.includes('::inline') ? `${base} (inline)` : base
}

function mediaKind(mime: string): MediaKind {
  const m = mime.toLowerCase()
  if (m.includes('svg')) return 'svg'
  if (m === 'image/gif') return 'gif'
  if (m.startsWith('image/')) return 'images'
  if (m.startsWith('video/')) return 'video'
  return 'other'
}
