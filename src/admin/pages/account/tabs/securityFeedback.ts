import type { CmsCurrentUser } from '@core/persistence'
import { t as translateNow } from '@admin/i18n'
import { pushToast } from '@ui/components/Toast'

export interface AccountSecurityProps {
  user: CmsCurrentUser
  busy: string | null
  runStepUp: <T>(fn: () => Promise<T>) => Promise<T>
  setSessionUser: (user: CmsCurrentUser) => void
  setBusy: (operation: string | null) => void
}

export function reportSecurityError(message: string) {
  pushToast({ kind: 'error', title: translateNow('account.feedback.updateFailedTitle'), body: message })
}

export function reportSecuritySuccess(message: string) {
  pushToast({ kind: 'success', title: message })
}
