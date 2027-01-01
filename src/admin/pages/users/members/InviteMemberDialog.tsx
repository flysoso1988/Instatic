import { useState } from 'react'
import { useT } from '@admin/i18n'
import { MemberTagsInput } from '@admin/shared/AccessRuleEditor'
import dialogStyles from '@admin/shared/dialogs/SiteCreateDialog/SiteCreateDialog.module.css'
import { InviteAccountDialog } from '../components/InviteAccountDialog'

export function InviteMemberDialog({ busy, mailAvailable, onClose, onInvite }: {
  busy: boolean
  mailAvailable: boolean
  onClose: () => void
  onInvite: (email: string, tags: string[], delivery: 'email' | 'link') => void
}) {
  const t = useT()
  const [tags, setTags] = useState<string[]>([])
  return (
    <InviteAccountDialog title={t('users.members.inviteTitle')} busy={busy} mailAvailable={mailAvailable} onClose={onClose}
      onInvite={(email, delivery) => onInvite(email, tags, delivery)}>
      <div className={dialogStyles.field}>
        <span className={dialogStyles.label}>{t('users.members.tagsOptional')}</span>
        <MemberTagsInput value={tags} onChange={setTags} disabled={busy} />
      </div>
    </InviteAccountDialog>
  )
}
