import { useState } from 'react'
import { AdminPageLayout } from '@admin/layouts/AdminPageLayout'
import { useAsyncResource } from '@admin/lib/useAsyncResource'
import { useLocation, useNavigate } from '@admin/lib/routing'
import { useAuthenticatedAdminUser } from '@admin/sessionContext'
import { CapabilityGroups, CapabilitySelectionSummary } from '@admin/shared/CapabilityPicker'
import { StepUpCancelledMessage, useStepUp } from '@admin/shared/StepUp'
import { Button } from '@ui/components/Button'
import { pushToast } from '@ui/components/Toast'
import { getErrorMessage } from '@core/utils/errorMessage'
import { t as translateNow, useT } from '@admin/i18n'
import type { CoreCapability } from '@core/capabilities'
import {
  decideMcpOAuthAuthorization,
  getMcpOAuthAuthorization,
} from '../../ai/api'
import {
  availableMcpCapabilityGroups,
  defaultMcpReadCapabilities,
} from './tabs/mcpCapabilities'
import styles from './McpOAuthAuthorizePage.module.css'

export function McpOAuthAuthorizePage() {
  const t = useT()
  const location = useLocation()
  const navigate = useNavigate()
  const currentUser = useAuthenticatedAdminUser()
  const { runStepUp } = useStepUp()
  const groups = availableMcpCapabilityGroups(currentUser, t)
  const [selected, setSelected] = useState<Set<CoreCapability>>(
    () => defaultMcpReadCapabilities(groups),
  )
  const [busy, setBusy] = useState(false)
  const { data, loading, error } = useAsyncResource(
    () => getMcpOAuthAuthorization(location.search),
    [location.search],
    { fallbackError: t('ai.oauth.loadError') },
  )

  async function decide(decision: 'approve' | 'deny') {
    if (!data) return
    setBusy(true)
    try {
      const body = {
        decision,
        request: data.request,
        ...(decision === 'approve' ? { capabilities: [...selected] } : {}),
      } as const
      const redirectUrl = decision === 'approve'
        ? await runStepUp(() => decideMcpOAuthAuthorization(body))
        : await decideMcpOAuthAuthorization(body)
      window.location.assign(redirectUrl)
    } catch (err) {
      if (err instanceof Error && err.message === StepUpCancelledMessage) return
      pushToast({
        kind: 'error',
        title: translateNow(decision === 'approve' ? 'ai.oauth.authorizeFailed' : 'ai.oauth.denyFailed'),
        body: getErrorMessage(err, translateNow('ai.oauth.unknownError')),
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminPageLayout
      workspace="ai"
      mode="workspace"
      footer={data && (
        <footer className={styles.footer} aria-label={t('ai.oauth.footerLabel')}>
          <div className={styles.footerContent}>
            <CapabilitySelectionSummary groups={groups} selected={selected} onChange={setSelected} />
            <div className={styles.actions}>
              <Button type="button" variant="secondary" size="sm" onClick={() => void decide('deny')} disabled={busy}>
                <span>{t('ai.oauth.deny')}</span>
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => void decide('approve')}
                disabled={busy || selected.size === 0}
              >
                <span>{busy ? t('ai.oauth.authorizing') : t('ai.oauth.authorize')}</span>
              </Button>
            </div>
          </div>
        </footer>
      )}
    >
      <div className={styles.pageBody}>
        <header className={styles.heading}>
          <h1>{t('ai.oauth.title')}</h1>
          <p>{t('ai.oauth.subtitle')}</p>
        </header>
        {loading && <div className={styles.stateCard}>{t('ai.oauth.loading')}</div>}
        {error && (
          <div className={styles.stateCard} role="alert">
            <h2>{t('ai.oauth.unavailableTitle')}</h2>
            <p>{error}</p>
            <Button type="button" variant="secondary" size="sm" onClick={() => navigate('/admin/ai')}>
              <span>{t('ai.oauth.back')}</span>
            </Button>
          </div>
        )}
        {data && (
          <>
            <section className={styles.clientCard} aria-labelledby="oauth-client-name">
              <div>
                <span className={styles.eyebrow}>{t('ai.oauth.requestingClient')}</span>
                <h2 id="oauth-client-name">{data.clientName}</h2>
                <p>
                  {t('ai.oauth.callbackNote')}
                </p>
              </div>
              <code>{data.callbackUrl}</code>
              <p className={styles.trustNote}>
                {t('ai.oauth.trustNote')}
              </p>
              <p>
                {t('ai.oauth.expiryNote', { days: data.grantExpiresInDays })}
              </p>
            </section>

            <section className={styles.permissions} aria-labelledby="oauth-permissions-title">
              <div>
                <h2 id="oauth-permissions-title">{t('ai.oauth.permissionsTitle')}</h2>
                <p>
                  {t('ai.oauth.permissionsNote')}
                </p>
              </div>
              <CapabilityGroups groups={groups} selected={selected} onChange={setSelected} />
            </section>
          </>
        )}
      </div>
    </AdminPageLayout>
  )
}
