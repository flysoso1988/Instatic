/**
 * Shared system binding sources — `page`, `site`, `route`.
 *
 * The dynamic binding picker lists these alongside post-types and data
 * tables in its left pane. Each entry declares the fields a binding can
 * resolve against; the publisher's render context guarantees the
 * matching frames are populated on every render.
 *
 * Field definitions are intentionally hand-maintained (rather than
 * derived from schemas) because they're small, stable, and we want
 * explicit user-facing labels per field — not auto-camelCase magic.
 *
 * Labels and descriptions are i18n keys resolved at render time. Built-in
 * field labels hold keys too; owner-defined member profile fields (merged in
 * by `memberSourceFields`) hold raw labels because they are site data.
 *
 * Each field's `format` lines up with `LoopSourceField['format']` so the
 * same compatibility filter the loop picker uses works here verbatim.
 */

import type { TranslationKey } from '@admin/i18n'
import type { LoopSourceField } from '@core/loops/types'

export type SystemSourceId = 'page' | 'site' | 'route' | 'member'

interface SystemSource {
  id: SystemSourceId
  labelKey: TranslationKey
  descriptionKey: TranslationKey
  fields: LoopSourceField[]
}

// ---------------------------------------------------------------------------
// page — current page being rendered
// ---------------------------------------------------------------------------

const PAGE_SOURCE: SystemSource = {
  id: 'page',
  labelKey: 'shared.binding.sources.page.label',
  descriptionKey: 'shared.binding.sources.page.description',
  fields: [
    { id: 'title', label: 'shared.binding.sources.page.fields.title' },
    { id: 'slug', label: 'shared.binding.sources.page.fields.slug' },
    { id: 'permalink', label: 'shared.binding.sources.page.fields.permalink', format: 'url' },
    { id: 'parentSlug', label: 'shared.binding.sources.page.fields.parentSlug' },
  ],
}

// ---------------------------------------------------------------------------
// site — site-level fields
// ---------------------------------------------------------------------------

const SITE_SOURCE: SystemSource = {
  id: 'site',
  labelKey: 'shared.binding.sources.site.label',
  descriptionKey: 'shared.binding.sources.site.description',
  fields: [
    { id: 'name', label: 'shared.binding.sources.site.fields.name' },
  ],
}

// ---------------------------------------------------------------------------
// route — current URL frame
// ---------------------------------------------------------------------------

const ROUTE_SOURCE: SystemSource = {
  id: 'route',
  labelKey: 'shared.binding.sources.route.label',
  descriptionKey: 'shared.binding.sources.route.description',
  fields: [
    { id: 'path', label: 'shared.binding.sources.route.fields.path', format: 'url' },
    { id: 'slug', label: 'shared.binding.sources.route.fields.slug' },
  ],
}

// ---------------------------------------------------------------------------
// member — the signed-in visitor
// ---------------------------------------------------------------------------

/**
 * Empty for a signed-out visitor. A value from here is different for every
 * visitor, so the publisher renders the element per visitor.
 *
 * `profile.name` is the profile field every site starts with. A field the
 * owner adds under member settings is bound the same way, by its id:
 * `{member.profile.<id>}`.
 */
const MEMBER_SOURCE: SystemSource = {
  id: 'member',
  labelKey: 'shared.binding.sources.member.label',
  descriptionKey: 'shared.binding.sources.member.description',
  fields: [
    { id: 'email', label: 'shared.binding.sources.member.fields.email' },
    { id: 'profile.name', label: 'shared.binding.sources.member.fields.profileName' },
    { id: 'tagList', label: 'shared.binding.sources.member.fields.tagList' },
    { id: 'appRequest.name', label: 'shared.binding.sources.member.fields.appRequestName' },
    { id: 'appRequest.access', label: 'shared.binding.sources.member.fields.appRequestAccess' },
    { id: 'appRequest.returnsTo', label: 'shared.binding.sources.member.fields.appRequestReturnsTo' },
    { id: 'appRequest.code', label: 'shared.binding.sources.member.fields.appRequestCode' },
    { id: 'appRequest.email', label: 'shared.binding.sources.member.fields.appRequestEmail' },
    { id: 'appRequest.message', label: 'shared.binding.sources.member.fields.appRequestMessage' },
    { id: 'appRequest.device', label: 'shared.binding.sources.member.fields.appRequestDevice' },
  ],
}

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

export const SYSTEM_SOURCES: readonly SystemSource[] = [
  PAGE_SOURCE,
  SITE_SOURCE,
  ROUTE_SOURCE,
  MEMBER_SOURCE,
]

/**
 * The member source's fields for a site: the fixed ones (email, tags) with
 * one `profile.<id>` entry per profile field the owner defined, in place of
 * the built-in `profile.name`.
 */
export function memberSourceFields(
  builtIn: readonly LoopSourceField[],
  profileFields: ReadonlyArray<{ id: string; label: string }>,
): LoopSourceField[] {
  const fixed = builtIn.filter((field) => !field.id.startsWith('profile.'))
  const [email, ...rest] = fixed
  return [
    ...(email ? [email] : []),
    ...profileFields.map((field) => ({ id: `profile.${field.id}`, label: field.label })),
    ...rest,
  ]
}
