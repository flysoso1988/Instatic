import { useEffect } from 'react'
import { getUserPreference } from '@core/persistence/userPreferences'
import { isCatalogLoaded, loadCatalog } from './catalog'
import { writeCachedLocale } from './locale'
import { getLocale, setLocale } from './store'

/**
 * After login, pull the user's persisted locale preference and apply it.
 * Runs fire-and-forget so it never delays the authenticated shell's first
 * paint; the cached/browser-detected locale is already active at that point.
 */
export function useLocalePreferenceSync(): void {
  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const stored = await getUserPreference('locale')
        if (cancelled || !stored) return
        const next = stored.locale
        if (next === getLocale() && isCatalogLoaded(next)) return
        const loaded = await loadCatalog(next)
        if (cancelled || !loaded) return
        setLocale(next)
        writeCachedLocale(next)
      } catch (err) {
        console.warn('[admin:i18n] failed to load locale preference:', err)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])
}
