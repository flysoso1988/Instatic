import { useId, useRef, useState, type ReactNode, type FormEvent } from 'react'
import { useT } from '@admin/i18n'
import dialogStyles from '@admin/shared/dialogs/SiteCreateDialog/SiteCreateDialog.module.css'
import { MAIL_ADDRESS_PATTERN } from '@core/mail'
import { Button } from '@ui/components/Button'
import { Dialog } from '@ui/components/Dialog'
import { Input } from '@ui/components/Input'

const ADDRESS_RE = new RegExp(MAIL_ADDRESS_PATTERN)

export function InviteAccountDialog({
  title,
  initialEmail = '',
  children,
  canInvite = true,
  busy,
  mailAvailable,
  onClose,
  onInvite,
}: {
  title: string
  initialEmail?: string
  children: ReactNode
  canInvite?: boolean
  busy: boolean
  /** Whether the site can email the link. When it cannot, the only way is a link to pass on. */
  mailAvailable: boolean
  onClose: () => void
  onInvite: (email: string, delivery: 'email' | 'link') => void
}) {
  const t = useT()
  const [email, setEmail] = useState(initialEmail)
  const formId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const emailId = useId()
  const valid = canInvite && ADDRESS_RE.test(email.trim())

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (valid && !busy) onInvite(email.trim(), mailAvailable ? 'email' : 'link')
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={title}
      size="sm"
      initialFocusRef={inputRef}
      footer={
        <>
          <Button variant="secondary" size="sm" type="button" onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </Button>
          {mailAvailable && (
            <Button
              variant="secondary"
              size="sm"
              type="button"
              disabled={!valid || busy}
              tooltip={t('users.invite.linkTooltip')}
              onClick={() => onInvite(email.trim(), 'link')}
            >
              {t('users.invite.createLinkInstead')}
            </Button>
          )}
          <Button variant="primary" size="sm" type="submit" form={formId} disabled={!valid} busy={busy}>
            {mailAvailable ? t('users.invite.sendInvitation') : t('users.invite.createInvitationLink')}
          </Button>
        </>
      }
    >
      <form id={formId} className={dialogStyles.form} onSubmit={handleSubmit}>
        <div className={dialogStyles.field}>
          <label htmlFor={emailId} className={dialogStyles.label}>
            {t('users.fields.emailAddress')}
          </label>
          <Input
            id={emailId}
            ref={inputRef}
            type="email"
            fieldSize="sm"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={t('users.invite.emailPlaceholder')}
            autoComplete="off"
            spellCheck={false}
          />
        </div>
        {children}
        <p className={dialogStyles.hint}>
          {mailAvailable ? t('users.invite.hintEmail') : t('users.invite.hintLink')}
        </p>
      </form>
    </Dialog>
  )
}
