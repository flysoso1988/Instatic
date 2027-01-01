import { useEffect, useState } from 'react'
import type { InstalledPlugin } from '@core/plugin-sdk'
import { checkPluginUpdate, verifiedUpdate, type PluginUpdateOffer } from '@core/plugins/updates'
import { getErrorMessage } from '@core/utils/errorMessage'
import { Button } from '@ui/components/Button'
import { pushToast } from '@ui/components/Toast'
import { useT, t as translateNow } from '@admin/i18n'

export function PluginUpdate({ plugin, onReview }: {
  plugin: InstalledPlugin
  onReview: (file: File, expected: { id: string; version: string }) => Promise<void>
}) {
  const t = useT()
  const [offer, setOffer] = useState<PluginUpdateOffer | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    void checkPluginUpdate(plugin, controller.signal).then(result => {
      if (!controller.signal.aborted) setOffer(result.status === 'available' ? result : null)
    }).catch(() => { /* Keep the manual check available if background discovery fails. */ })
    return () => controller.abort()
  }, [plugin])

  async function check() {
    setBusy(true)
    try {
      const result = await checkPluginUpdate(plugin)
      setOffer(result.status === 'available' ? result : null)
      if (result.status === 'available') {
        if (offer?.version === result.version) await onReview(await verifiedUpdate(plugin, result), { id: plugin.id, version: result.version })
      } else if (result.status === 'current') {
        pushToast({ kind: 'info', title: translateNow('plugins.update.upToDate', { name: plugin.name }) })
      } else {
        throw new Error(translateNow('plugins.update.membershipRequired'))
      }
    } catch (error) {
      pushToast({
        kind: 'error',
        title: translateNow('plugins.update.failedTitle', { name: plugin.name }),
        body: getErrorMessage(error, translateNow('plugins.update.tryAgain')),
      })
    } finally {
      setBusy(false)
    }
  }

  return <Button size="sm" variant={offer ? 'primary' : 'secondary'} disabled={busy} tooltip={offer?.notes} onClick={() => void check()}>
    {offer ? t('plugins.update.updateTo', { version: offer.version }) : t('plugins.update.checkForUpdates')}
  </Button>
}
