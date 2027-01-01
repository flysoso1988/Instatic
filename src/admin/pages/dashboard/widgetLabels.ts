import type { DashboardWidgetDefinition } from '@core/dashboard'
import type { TFunction, TranslationKey } from '@admin/i18n'

/**
 * Module-scope widget registrations store stable ids, not translated copy —
 * the registry is built once at import time, so embedding English labels there
 * would freeze them across locale switches. Resolve first-party labels from
 * the catalog at render time; plugin widgets keep their own `name` /
 * `description`.
 */
const WIDGET_NAME_KEYS: Record<string, TranslationKey> = {
  pages: 'dashboard.widgets.heading.pages',
  posts: 'dashboard.widgets.heading.posts',
  storage: 'dashboard.widgets.heading.storage',
  activity: 'dashboard.widgets.heading.activity',
  publish: 'dashboard.widgets.heading.publish',
  plugins: 'dashboard.widgets.heading.plugins',
  media: 'dashboard.widgets.heading.media',
  status: 'dashboard.widgets.heading.status',
  domain: 'dashboard.widgets.heading.domain',
  aiUsage: 'dashboard.widgets.heading.aiUsage',
}

const WIDGET_DESCRIPTION_KEYS: Record<string, TranslationKey> = {
  pages: 'dashboard.widgets.description.pages',
  posts: 'dashboard.widgets.description.posts',
  storage: 'dashboard.widgets.description.storage',
  activity: 'dashboard.widgets.description.activity',
  publish: 'dashboard.widgets.description.publish',
  plugins: 'dashboard.widgets.description.plugins',
  media: 'dashboard.widgets.description.media',
  status: 'dashboard.widgets.description.status',
  domain: 'dashboard.widgets.description.domain',
  aiUsage: 'dashboard.widgets.description.aiUsage',
}

export function widgetName(definition: DashboardWidgetDefinition, t: TFunction): string {
  const key = WIDGET_NAME_KEYS[definition.id]
  return key ? t(key) : definition.name
}

export function widgetDescription(definition: DashboardWidgetDefinition, t: TFunction): string {
  const key = WIDGET_DESCRIPTION_KEYS[definition.id]
  return key ? t(key) : definition.description
}
