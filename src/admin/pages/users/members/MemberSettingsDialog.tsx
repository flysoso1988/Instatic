/**
 * Member settings: who can sign up, which fields a profile has, and which
 * pages of the site the links in member emails open.
 */
import { useId, useState, type FormEvent } from 'react'
import { useT, t as translateNow, type TranslationKey } from '@admin/i18n'
import dialogStyles from '@admin/shared/dialogs/SiteCreateDialog/SiteCreateDialog.module.css'
import {
  memberPageIsLive,
  memberPageState,
  type MemberPageKey,
  type MemberPageOption,
  type MemberPages,
  type MemberProfileField,
  type MemberSettings,
  type MemberSignupMode,
} from '@core/members'
import { Button } from '@ui/components/Button'
import { Dialog } from '@ui/components/Dialog'
import { Input } from '@ui/components/Input'
import { Select } from '@ui/components/Select'
import { Switch } from '@ui/components/Switch'
import { PlusIcon } from 'pixel-art-icons/icons/plus'
import { TrashSolidIcon } from 'pixel-art-icons/icons/trash-solid'
import styles from './Members.module.css'

const FORM_ID = 'member-settings-form'

const SIGNUP_OPTIONS: Array<{ value: MemberSignupMode; labelKey: TranslationKey }> = [
  { value: 'open', labelKey: 'users.memberSettings.signupOptions.open' },
  { value: 'invite', labelKey: 'users.memberSettings.signupOptions.invite' },
  { value: 'closed', labelKey: 'users.memberSettings.signupOptions.closed' },
]

const SIGNUP_HINT_KEYS: Record<MemberSignupMode, TranslationKey> = {
  open: 'users.memberSettings.signupHints.open',
  invite: 'users.memberSettings.signupHints.invite',
  closed: 'users.memberSettings.signupHints.closed',
}

const FIELD_TYPE_OPTIONS: Array<{ value: MemberProfileField['type']; labelKey: TranslationKey }> = [
  { value: 'text', labelKey: 'users.memberSettings.fieldTypes.text' },
  { value: 'textarea', labelKey: 'users.memberSettings.fieldTypes.textarea' },
  { value: 'checkbox', labelKey: 'users.memberSettings.fieldTypes.checkbox' },
]

/**
 * Member features run on pages the owner builds; there are no built-in ones.
 * `hint` says what the page is for, `off` what does not happen while no
 * page is chosen.
 */
const PAGE_FIELDS: Array<{
  key: MemberPageKey
  labelKey: TranslationKey
  hintKey: TranslationKey
  offKey: TranslationKey
}> = [
  {
    key: 'login',
    labelKey: 'users.memberSettings.pages.login.label',
    hintKey: 'users.memberSettings.pages.login.hint',
    offKey: 'users.memberSettings.pages.login.off',
  },
  {
    key: 'afterLogin',
    labelKey: 'users.memberSettings.pages.afterLogin.label',
    hintKey: 'users.memberSettings.pages.afterLogin.hint',
    offKey: 'users.memberSettings.pages.afterLogin.off',
  },
  {
    key: 'verify',
    labelKey: 'users.memberSettings.pages.verify.label',
    hintKey: 'users.memberSettings.pages.verify.hint',
    offKey: 'users.memberSettings.pages.verify.off',
  },
  {
    key: 'reset',
    labelKey: 'users.memberSettings.pages.reset.label',
    hintKey: 'users.memberSettings.pages.reset.hint',
    offKey: 'users.memberSettings.pages.reset.off',
  },
  {
    key: 'magic',
    labelKey: 'users.memberSettings.pages.magic.label',
    hintKey: 'users.memberSettings.pages.magic.hint',
    offKey: 'users.memberSettings.pages.magic.off',
  },
  {
    key: 'invite',
    labelKey: 'users.memberSettings.pages.invite.label',
    hintKey: 'users.memberSettings.pages.invite.hint',
    offKey: 'users.memberSettings.pages.invite.off',
  },
  {
    key: 'emailChange',
    labelKey: 'users.memberSettings.pages.emailChange.label',
    hintKey: 'users.memberSettings.pages.emailChange.hint',
    offKey: 'users.memberSettings.pages.emailChange.off',
  },
  {
    key: 'appPair',
    labelKey: 'users.memberSettings.pages.appPair.label',
    hintKey: 'users.memberSettings.pages.appPair.hint',
    offKey: 'users.memberSettings.pages.appPair.off',
  },
  {
    key: 'appSignIn',
    labelKey: 'users.memberSettings.pages.appSignIn.label',
    hintKey: 'users.memberSettings.pages.appSignIn.hint',
    offKey: 'users.memberSettings.pages.appSignIn.off',
  },
]

/** Why sign-up does not work yet in a mode that needs a page, or null when it does. */
function signupBlocker(mode: MemberSignupMode, pages: MemberPages, options: readonly MemberPageOption[]): string | null {
  if (mode === 'open' && !memberPageIsLive('verify', pages, options)) {
    return translateNow('users.memberSettings.signupBlockerVerify')
  }
  if (mode === 'invite' && !memberPageIsLive('invite', pages, options)) {
    return translateNow('users.memberSettings.signupBlockerInvite')
  }
  return null
}

const NOT_SET = ''

/** What to say under a page picker: a problem with the chosen page, or what the slot is for. */
function pageNote(
  key: MemberPageKey,
  pages: MemberPages,
  options: readonly MemberPageOption[],
  hint: string,
  off: string,
): { text: string; problem: boolean } {
  const state = memberPageState(key, pages, options)
  switch (state.kind) {
    case 'unset':
      return { text: translateNow('users.memberSettings.pageNotes.unset', { hint, off }), problem: false }
    case 'missing':
      return { text: translateNow('users.memberSettings.pageNotes.deleted'), problem: true }
    case 'unpublished':
      return {
        text: translateNow('users.memberSettings.pageNotes.unpublished', { title: state.page.title }),
        problem: true,
      }
    case 'no_form':
      return {
        text: translateNow('users.memberSettings.pageNotes.noForm', {
          form: state.formLabel,
          page: state.page.title,
        }),
        problem: true,
      }
    case 'ready':
      // A signed-out visitor an app sends to an open page can do nothing
      // there; on a members page they are sent to sign in and come back.
      if (key === 'appPair' && state.page.membersOnly) {
        return {
          text: translateNow('users.memberSettings.pageNotes.appPairRequiresPublic'),
          problem: true,
        }
      }
      if (key === 'appSignIn' && !state.page.membersOnly) {
        return {
          text: translateNow('users.memberSettings.pageNotes.appSignInRequiresMembers', {
            page: state.page.title,
          }),
          problem: true,
        }
      }
      return {
        text: translateNow('users.memberSettings.pageNotes.ready', {
          hint,
          path: state.page.publishedPath ?? '',
        }),
        problem: false,
      }
  }
}

const FIELD_ID_RE = /^[a-z][a-zA-Z0-9_]{0,39}$/
const RESERVED_FIELD_IDS = ['email', 'password', 'token', 'currentPassword', 'newPassword']

/** A field id from its label: "Company name" becomes `companyName`. */
function fieldIdFromLabel(label: string): string {
  const words = label.trim().split(/[^a-zA-Z0-9]+/).filter(Boolean)
  const id = words
    .map((word, index) => (index === 0 ? word.toLowerCase() : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()))
    .join('')
  return id.replace(/^[^a-z]+/, '').slice(0, 40)
}

function fieldProblem(field: MemberProfileField, all: readonly MemberProfileField[]): string | null {
  if (field.label.trim() === '') return translateNow('users.memberSettings.fieldProblems.labelRequired')
  if (!FIELD_ID_RE.test(field.id)) return translateNow('users.memberSettings.fieldProblems.idInvalid')
  if (RESERVED_FIELD_IDS.includes(field.id)) {
    return translateNow('users.memberSettings.fieldProblems.idReserved', { id: field.id })
  }
  if (all.filter((other) => other.id === field.id).length > 1) {
    return translateNow('users.memberSettings.fieldProblems.idDuplicate')
  }
  return null
}

export function MemberSettingsDialog({
  settings,
  pageOptions,
  canEdit,
  busy,
  onClose,
  onSave,
}: {
  settings: MemberSettings
  pageOptions: readonly MemberPageOption[]
  canEdit: boolean
  busy: boolean
  onClose: () => void
  onSave: (settings: MemberSettings) => void
}) {
  const t = useT()
  const [signupMode, setSignupMode] = useState<MemberSignupMode>(settings.signupMode)
  const [fields, setFields] = useState<MemberProfileField[]>(settings.profileFields)
  const [pages, setPages] = useState<MemberPages>(settings.pages)
  const signupId = useId()
  const idPrefix = useId()

  const signupOptions = SIGNUP_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
  }))
  const fieldTypeOptions = FIELD_TYPE_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
  }))

  const fieldProblems = fields.map((field) => fieldProblem(field, fields))
  const pageMissing = PAGE_FIELDS.some(({ key }) => memberPageState(key, pages, pageOptions).kind === 'missing')
  const valid = fieldProblems.every((problem) => problem === null) && !pageMissing
  const pageSelectOptions = [
    { value: NOT_SET, label: t('users.memberSettings.notSet') },
    ...pageOptions.map((page) => ({ value: page.id, label: `${page.title} (${page.path})` })),
  ]
  const disabled = !canEdit || busy
  const blocker = signupBlocker(signupMode, pages, pageOptions)

  function patchField(index: number, patch: Partial<MemberProfileField>) {
    setFields((current) => current.map((field, at) => (at === index ? { ...field, ...patch } : field)))
  }

  function setPage(key: MemberPageKey, pageId: string) {
    setPages((current) => {
      const next = { ...current }
      if (pageId === NOT_SET) delete next[key]
      else next[key] = pageId
      return next
    })
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!valid || disabled) return
    onSave({ signupMode, profileFields: fields.map((field) => ({ ...field, label: field.label.trim() })), pages })
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('users.memberSettings.title')}
      size="xl"
      footer={
        <>
          <Button variant="secondary" size="sm" type="button" onClick={onClose} disabled={busy}>
            {canEdit ? t('common.cancel') : t('common.close')}
          </Button>
          {canEdit && (
            <Button variant="primary" size="sm" type="submit" form={FORM_ID} disabled={!valid} busy={busy}>
              {t('users.memberSettings.save')}
            </Button>
          )}
        </>
      }
    >
      <form id={FORM_ID} className={dialogStyles.form} onSubmit={handleSubmit}>
        {!canEdit && (
          <p className={dialogStyles.hint}>{t('users.memberSettings.readOnlyHint')}</p>
        )}

        <div className={dialogStyles.field}>
          <label htmlFor={signupId} className={dialogStyles.label}>
            {t('users.memberSettings.whoCanSignUp')}
          </label>
          <Select
            id={signupId}
            fieldSize="sm"
            value={signupMode}
            options={signupOptions}
            disabled={disabled}
            onChange={(event) => {
              const next = SIGNUP_OPTIONS.find((option) => option.value === event.currentTarget.value)
              if (next) setSignupMode(next.value)
            }}
          />
          <p className={dialogStyles.hint}>{t(SIGNUP_HINT_KEYS[signupMode])}</p>
          {blocker && (
            <p role="status" className={dialogStyles.errorText}>{blocker}</p>
          )}
        </div>

        <fieldset className={dialogStyles.group}>
          <legend className={dialogStyles.groupTitle}>{t('users.memberSettings.profileFields')}</legend>
          <p className={dialogStyles.hint}>
            {t('users.memberSettings.profileFieldsHintBefore')}
            {' '}<code>{'{member.profile.<id>}'}</code>
            {' '}{t('users.memberSettings.profileFieldsHintAfter')}
          </p>
          {fields.length === 0 && (
            <p className={dialogStyles.hint}>{t('users.memberSettings.noProfileFields')}</p>
          )}
          {fields.map((field, index) => (
            <div
              key={index}
              className={styles.fieldRow}
              role="group"
              aria-label={t('users.memberSettings.profileFieldGroup', { number: index + 1 })}
            >
              <div className={dialogStyles.field}>
                <label htmlFor={`${idPrefix}-label-${index}`} className={dialogStyles.label}>
                  {t('users.memberSettings.fieldLabel')}
                </label>
                <Input
                  id={`${idPrefix}-label-${index}`}
                  fieldSize="sm"
                  value={field.label}
                  disabled={disabled}
                  onChange={(event) => {
                    const label = event.target.value
                    // The id follows the label until someone edits the id by hand.
                    const idFollows = field.id === fieldIdFromLabel(field.label)
                    patchField(index, idFollows ? { label, id: fieldIdFromLabel(label) } : { label })
                  }}
                />
              </div>
              <div className={dialogStyles.field}>
                <label htmlFor={`${idPrefix}-id-${index}`} className={dialogStyles.label}>
                  {t('users.memberSettings.fieldId')}
                </label>
                <Input
                  id={`${idPrefix}-id-${index}`}
                  fieldSize="sm"
                  value={field.id}
                  disabled={disabled}
                  invalid={fieldProblems[index] !== null && field.id !== ''}
                  onChange={(event) => patchField(index, { id: event.target.value.trim() })}
                  autoCapitalize="none"
                  spellCheck={false}
                />
              </div>
              <div className={dialogStyles.field}>
                <label htmlFor={`${idPrefix}-type-${index}`} className={dialogStyles.label}>
                  {t('users.memberSettings.fieldType')}
                </label>
                <Select
                  id={`${idPrefix}-type-${index}`}
                  fieldSize="sm"
                  value={field.type}
                  options={fieldTypeOptions}
                  disabled={disabled}
                  onChange={(event) => {
                    const next = FIELD_TYPE_OPTIONS.find((option) => option.value === event.currentTarget.value)
                    if (next) patchField(index, { type: next.value })
                  }}
                />
              </div>
              <label className={styles.requiredToggle}>
                <Switch
                  checked={field.required}
                  disabled={disabled}
                  onCheckedChange={(required) => patchField(index, { required })}
                />
                <span>{t('users.memberSettings.required')}</span>
              </label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                iconOnly
                aria-label={t('users.memberSettings.removeFieldAria', { label: field.label || index + 1 })}
                tooltip={t('users.memberSettings.removeFieldTooltip')}
                disabled={disabled}
                onClick={() => setFields((current) => current.filter((_, at) => at !== index))}
              >
                <TrashSolidIcon size={12} aria-hidden="true" />
              </Button>
              {fieldProblems[index] && (field.label !== '' || field.id !== '') && (
                <p role="alert" className={`${dialogStyles.errorText} ${styles.fieldRowProblem}`}>{fieldProblems[index]}</p>
              )}
            </div>
          ))}
          {canEdit && (
            <div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={busy || fields.length >= 30}
                onClick={() => setFields((current) => [...current, { id: '', label: '', type: 'text', required: false }])}
              >
                <PlusIcon size={12} aria-hidden="true" />
                {t('users.memberSettings.addField')}
              </Button>
            </div>
          )}
        </fieldset>

        <fieldset className={dialogStyles.group}>
          <legend className={dialogStyles.groupTitle}>{t('users.memberSettings.memberPages')}</legend>
          <p className={dialogStyles.hint}>
            {t('users.memberSettings.memberPagesHint')}
          </p>
          {pageOptions.length === 0 && (
            <p className={dialogStyles.hint}>{t('users.memberSettings.noPagesYet')}</p>
          )}
          <div className={styles.pageGrid}>
            {PAGE_FIELDS.map(({ key, labelKey, hintKey, offKey }) => {
              const note = pageNote(key, pages, pageOptions, t(hintKey), t(offKey))
              const deleted = memberPageState(key, pages, pageOptions).kind === 'missing'
              return (
                <div key={key} className={dialogStyles.field}>
                  <label htmlFor={`${idPrefix}-page-${key}`} className={dialogStyles.label}>
                    {t(labelKey)}
                  </label>
                  <Select
                    id={`${idPrefix}-page-${key}`}
                    fieldSize="sm"
                    value={pages[key] ?? NOT_SET}
                    options={deleted
                      ? [
                          ...pageSelectOptions,
                          { value: pages[key] ?? NOT_SET, label: t('users.memberSettings.deletedPage') },
                        ]
                      : pageSelectOptions}
                    disabled={disabled}
                    invalid={deleted}
                    onChange={(event) => setPage(key, event.currentTarget.value)}
                  />
                  <p role={note.problem ? 'status' : undefined} className={note.problem ? styles.pageProblem : dialogStyles.hint}>
                    {note.text}
                  </p>
                </div>
              )
            })}
          </div>
        </fieldset>
      </form>
    </Dialog>
  )
}
