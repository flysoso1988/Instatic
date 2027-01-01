/**
 * fieldGuards — PostType field classification + the human-readable field-type
 * label map. Pure logic shared by FieldsSection and FieldSchemaComposer.
 *
 * PostType field guards:
 *   - Mandatory built-ins (title, slug): locked — no edit/delete.
 *   - Optional built-ins (body, featuredMedia, seoTitle, seoDescription):
 *     deletable; editable for description/required only.
 *   - Custom non-built-in fields: fully editable and deletable.
 */
import { t as translateNow, type TranslationKey } from '@admin/i18n'
import {
  POST_TYPE_MANDATORY_FIELD_IDS,
  type DataField,
  type DataFieldType,
  type DataTable,
} from '@core/data/schemas'
import { isPostTypeBuiltInFieldId } from '@core/data/fields'

export const FIELD_TYPE_LABEL_KEYS: Record<DataFieldType, TranslationKey> = {
  text: 'data.fieldTypes.text',
  longText: 'data.fieldTypes.longText',
  richText: 'data.fieldTypes.richText',
  number: 'data.fieldTypes.number',
  boolean: 'data.fieldTypes.boolean',
  date: 'data.fieldTypes.date',
  dateTime: 'data.fieldTypes.dateTime',
  select: 'data.fieldTypes.select',
  multiSelect: 'data.fieldTypes.multiSelect',
  url: 'data.fieldTypes.url',
  email: 'data.fieldTypes.email',
  media: 'data.fieldTypes.media',
  relation: 'data.fieldTypes.relation',
  repeater: 'data.fieldTypes.repeater',
  pageTree: 'data.fieldTypes.pageTree',
  fieldSchema: 'data.fieldTypes.fieldSchema',
}

export function isMandatoryField(fieldId: string): boolean {
  return (POST_TYPE_MANDATORY_FIELD_IDS as readonly string[]).includes(fieldId)
}

export function isOptionalBuiltIn(field: DataField): boolean {
  return field.builtIn === true && !isMandatoryField(field.id)
}

/**
 * A built-in field on a SYSTEM table — frozen for everyone (the server rejects
 * edits/removals via `assertSystemTableUpdateAllowed`). Unlike a post type's
 * optional built-ins, these are not editable at all.
 */
export function isSystemBuiltInField(field: DataField, table: Pick<DataTable, 'system'>): boolean {
  return table.system === true && field.builtIn === true
}

/**
 * Whether a field's DEFINITION is fully frozen — no edit, no delete, no
 * reorder. Covers post-type mandatory fields and every built-in on a system
 * table.
 */
export function isFieldFullyLocked(field: DataField, table: DataTable): boolean {
  if (table.kind === 'postType' && isMandatoryField(field.id)) return true
  if (isSystemBuiltInField(field, table)) return true
  return false
}

/** Whether a field can be deleted from its table. */
export function isFieldDeletable(field: DataField, table: DataTable): boolean {
  if (field.id === table.primaryFieldId) return false
  if (isFieldFullyLocked(field, table)) return false
  return true
}

/** Tooltip text for a disabled delete button, if applicable. */
export function deleteTooltip(field: DataField, table: DataTable): string | undefined {
  if (field.id === table.primaryFieldId) return translateNow('data.fields.deletePrimary')
  if (table.kind === 'postType' && isMandatoryField(field.id)) {
    return translateNow('data.fields.deleteMandatory')
  }
  if (isSystemBuiltInField(field, table)) {
    return translateNow('data.fields.deleteSystemBuiltIn')
  }
  return undefined
}

/** Whether the label input should be locked for this field. */
export function isLabelLocked(field: DataField, table: DataTable): boolean {
  if (table.kind === 'postType' && isPostTypeBuiltInFieldId(field.id)) return true
  if (isSystemBuiltInField(field, table)) return true
  return false
}
