import { withPageSlugs, type ImportPlan } from '@core/siteImport'
import {
  filterPlanBySelection,
  type ConflictResolutionMaps,
  type ImportSelection,
} from './importPlanning'

type CurrentSite = Parameters<typeof withPageSlugs>[1]

export interface AnalyzeNextState {
  filtered: ImportPlan
  resolutions: ConflictResolutionMaps
  hasConflicts: boolean
}

export function deriveAnalyzeNextState(
  plan: ImportPlan,
  selection: ImportSelection,
  currentSite: CurrentSite,
  pageSlugOverrides: Map<string, string>,
  resolutions: ConflictResolutionMaps,
): AnalyzeNextState {
  // Page conflicts are checked again against the final slugs: the selected
  // pages only, with the slugs typed in the Review step.
  const filtered = withPageSlugs(filterPlanBySelection(plan, selection), currentSite, pageSlugOverrides)
  // A page whose conflict is unchanged keeps the choice already made for it.
  const nextPageResolutions: ConflictResolutionMaps['pages'] = new Map(
    filtered.conflicts.pages.map((c) => {
      const previous = plan.conflicts.pages.find((p) => p.source === c.source && p.desiredSlug === c.desiredSlug)
      const chosen = previous ? resolutions.pages.get(c.source) : undefined
      return [c.source, chosen ?? c.defaultResolution] as const
    }),
  )
  const nextResolutions = { ...resolutions, pages: nextPageResolutions }
  const hasConflicts =
    filtered.conflicts.pages.length > 0 ||
    filtered.conflicts.rules.length > 0 ||
    filtered.conflicts.tokens.length > 0 ||
    filtered.conflicts.crossSheetClasses.length > 0 ||
    filtered.conflicts.files.length > 0 ||
    filtered.conflicts.media.length > 0
  return { filtered, resolutions: nextResolutions, hasConflicts }
}
