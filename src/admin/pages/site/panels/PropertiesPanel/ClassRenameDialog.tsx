/** ClassRenameDialog — modal form for renaming a selector/class. */

import { useState, useRef, useEffect, useId, type FormEvent } from 'react'
import { Button } from '@ui/components/Button'
import { Dialog } from '@ui/components/Dialog'
import { Input } from '@ui/components/Input'
import dialogStyles from '../../../../shared/dialogs/SiteCreateDialog/SiteCreateDialog.module.css'
import { getErrorMessage } from '@core/utils/errorMessage'
import { t as translateNow, useT } from '@admin/i18n'

const CLASS_RENAME_FORM_ID = 'class-rename-form'

export function ClassRenameDialog({
  initialValue,
  onCancel,
  onRename,
}: {
  initialValue: string
  onCancel: () => void
  onRename: (name: string) => void
}) {
  const t = useT()
  const [name, setName] = useState(initialValue)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const trimmedName = name.trim()
  const nameInputId = useId()

  useEffect(() => {
    requestAnimationFrame(() => inputRef.current?.select())
  }, [])

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!trimmedName) return

    try {
      onRename(trimmedName)
    } catch (err) {
      setError(getErrorMessage(err, translateNow('site.properties.classRename.failed')).replace(/^\[[^\]]+\]\s*/, ''))
    }
  }

  return (
    <Dialog
      open
      onClose={onCancel}
      title={t('site.properties.classRename.title')}
      size="sm"
      initialFocusRef={inputRef}
      footer={
        <>
          <Button variant="secondary" size="sm" type="button" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            type="submit"
            form={CLASS_RENAME_FORM_ID}
            disabled={!trimmedName}
          >
            {t('common.save')}
          </Button>
        </>
      }
    >
      <form id={CLASS_RENAME_FORM_ID} className={dialogStyles.form} onSubmit={handleSubmit}>
        <div className={dialogStyles.field}>
          <label htmlFor={nameInputId} className={dialogStyles.label}>{t('shared.fields.name')}</label>
          <Input
            id={nameInputId}
            ref={inputRef}
            fieldSize="sm"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setError(null)
            }}
            aria-label={t('site.properties.selectorHeader.className')}
            autoComplete="off"
            spellCheck={false}
          />
        </div>
        {error && <p role="alert" className={dialogStyles.errorText}>{error}</p>}
      </form>
    </Dialog>
  )
}
