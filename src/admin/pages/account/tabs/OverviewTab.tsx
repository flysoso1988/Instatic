import { useState } from 'react'
import type { CmsCurrentUser } from '@core/persistence'
import { useAdminSessionSetter } from '@admin/sessionContext'
import { useStepUp } from '@admin/shared/StepUp'
import { useT } from '@admin/i18n'
import { ProfileHeader } from './ProfileHeader'
import { MfaSettingsCards } from './MfaSettingsCards'
import { SignInRow } from './SignInRow'
import { StepUpSettingsCard } from './StepUpSettingsCard'
import { LanguageRow } from './LanguageRow'
import styles from '../AccountPage.module.css'

export function OverviewTab({ user }: { user: CmsCurrentUser }) {
  const t = useT()
  const { runStepUp } = useStepUp()
  const setSessionUser = useAdminSessionSetter()
  const [busy, setBusy] = useState<string | null>(null)
  const security = { user, busy, setBusy, runStepUp, setSessionUser }
  const signInDetails = t('account.overview.signInDetails')
  const accountProtection = t('account.overview.accountProtection')
  const preferences = t('account.overview.preferences')

  return (
    <div className={styles.overview}>
      <ProfileHeader user={user} />
      <section className={styles.rowGroup} aria-label={signInDetails}>
        <h2>{signInDetails}</h2>
        <SignInRow {...security} field="email" />
        <SignInRow {...security} field="password" />
      </section>
      <section className={styles.rowGroup} aria-label={accountProtection}>
        <h2>{accountProtection}</h2>
        <MfaSettingsCards {...security} />
        <StepUpSettingsCard {...security} />
      </section>
      <section className={styles.rowGroup} aria-label={preferences}>
        <h2>{preferences}</h2>
        <LanguageRow />
      </section>
    </div>
  )
}
