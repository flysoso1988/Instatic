import { afterEach, describe, expect, it } from 'bun:test'
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { ToastProvider } from '@ui/components/Toast'
import { LanguageRow } from '@admin/pages/account/tabs/LanguageRow'
import {
  LOCALE_STORAGE_KEY,
  changeLocale,
  formatDate,
  formatList,
  formatNumber,
  formatRelativeTime,
  getLocale,
  resolveLocaleFromTags,
  t,
  useLocalePreferenceSync,
  useT,
} from '@admin/i18n'
import {
  USER_PREFERENCE_KEYS,
  USER_PREFERENCE_SCHEMAS,
} from '@core/persistence/userPreferences'
import { parseValue, safeParseValue } from '@core/utils/typeboxHelpers'
import { isPluralMessages } from '@admin/i18n/messages'
import { en } from '@admin/i18n/locales/en'
import { zhCN } from '@admin/i18n/locales/zh-CN'

function flattenCatalog(value: unknown, prefix = ''): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  if (typeof value !== 'object' || value === null) return out
  for (const [key, child] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (typeof child === 'string' || isPluralMessages(child)) {
      out[path] = child
    } else {
      Object.assign(out, flattenCatalog(child, path))
    }
  }
  return out
}

const originalFetch = globalThis.fetch

async function resetLocale(): Promise<void> {
  await changeLocale('en')
  localStorage.clear()
  document.documentElement.lang = ''
}

afterEach(async () => {
  cleanup()
  globalThis.fetch = originalFetch
  await resetLocale()
})

describe('admin i18n runtime', () => {
  it('matches browser tags to supported locales', () => {
    expect(resolveLocaleFromTags(['fr-FR', 'zh'])).toBe('zh-CN')
    expect(resolveLocaleFromTags(['en-US'])).toBe('en')
    expect(resolveLocaleFromTags(['de-DE', 'ja-JP'])).toBeNull()
  })

  it('translates, interpolates and pluralizes across namespaces', async () => {
    expect(t('account.title')).toBe('Account')
    expect(t('common.pluginsInError', { count: 1 })).toBe('1 plugin needs attention')
    expect(t('common.pluginsInError', { count: 3 })).toBe('3 plugins need attention')

    await act(async () => {
      await changeLocale('zh-CN')
    })

    expect(t('account.title')).toBe('账号')
    expect(t('common.pluginsInError', { count: 3 })).toBe('3 个插件需要处理')
    expect(t('common.save')).toBe('保存')
    expect(t('nav.dashboard')).toBe('仪表盘')
    expect(t('preauth.loginTitle')).toBe('管理员登录')
    expect(t('dashboard.widgets.heading.pages')).toBe('页面')
  })

  it('ships a complete zh-CN catalog with no stray keys', () => {
    const enFlat = flattenCatalog(en)
    const zhFlat = flattenCatalog(zhCN)
    const missing = Object.keys(enFlat).filter((key) => !(key in zhFlat))
    const extra = Object.keys(zhFlat).filter((key) => !(key in enFlat))
    expect(missing).toEqual([])
    expect(extra).toEqual([])
    for (const [key, value] of Object.entries(zhFlat)) {
      if (typeof value === 'string') expect(value.trim().length, key).toBeGreaterThan(0)
      else if (isPluralMessages(value)) expect(value.variants.other?.trim().length, key).toBeGreaterThan(0)
    }
  })

  it('changes locale in place, updates <html lang> and caches the choice', async () => {
    function Probe() {
      const translate = useT()
      return <span data-testid="probe">{translate('account.title')}</span>
    }

    render(<Probe />)
    expect(screen.getByTestId('probe').textContent).toBe('Account')

    await act(async () => {
      await changeLocale('zh-CN')
    })

    expect(getLocale()).toBe('zh-CN')
    expect(screen.getByTestId('probe').textContent).toBe('账号')
    expect(document.documentElement.lang).toBe('zh-CN')
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('zh-CN')
  })

  it('switches language from the account language selector and saves the preference', async () => {
    let savedBody: unknown = null
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url.endsWith('/admin/api/cms/me/preferences/locale') && init?.method === 'PUT') {
        savedBody = JSON.parse(String(init.body))
        return new Response(JSON.stringify({ value: { locale: 'zh-CN' } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      return originalFetch(input, init)
    }) as typeof fetch

    render(
      <>
        <LanguageRow />
        <ToastProvider />
      </>,
    )

    expect(screen.getByText('Interface language')).toBeTruthy()
    fireEvent.click(screen.getByTestId('account-language-select'))
    fireEvent.click(screen.getByRole('option', { name: '简体中文' }))

    await waitFor(() => {
      expect(screen.getByText('界面语言')).toBeTruthy()
    })
    expect(savedBody).toEqual({ value: { locale: 'zh-CN' } })
    expect(screen.getByText('界面语言已更新。')).toBeTruthy()
  })

  it('formats dates, numbers, lists and relative time for the active locale', () => {
    const date = Date.UTC(2026, 0, 15, 12, 0, 0)
    expect(formatDate(date, { timeZone: 'UTC', month: 'long', day: 'numeric' }, 'en')).toBe('January 15')
    expect(formatDate(date, { timeZone: 'UTC', month: 'long', day: 'numeric' }, 'zh-CN')).toContain('1月')
    expect(formatNumber(1234.5, { maximumFractionDigits: 1 }, 'en')).toBe('1,234.5')
    expect(formatList(['a', 'b'], {}, 'en')).toBe('a and b')
    expect(formatList(['a', 'b'], {}, 'zh-CN')).toBe('a和b')
    expect(formatRelativeTime(-1, 'day', {}, 'en')).toBe('1 day ago')
  })

  it('syncs the persisted user locale preference after login', async () => {
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url.endsWith('/admin/api/cms/me/preferences/locale') && (init?.method ?? 'GET') === 'GET') {
        return new Response(JSON.stringify({ value: { locale: 'zh-CN' } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      return originalFetch(input, init)
    }) as typeof fetch

    renderHook(() => useLocalePreferenceSync())

    await waitFor(() => {
      expect(getLocale()).toBe('zh-CN')
    })
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('zh-CN')
  })
})

describe('locale user preference schema', () => {
  it('whitelists the locale preference key', () => {
    expect(USER_PREFERENCE_KEYS).toContain('locale')
  })

  it('accepts supported locales and rejects unsupported ones', () => {
    expect(parseValue(USER_PREFERENCE_SCHEMAS.locale, { locale: 'zh-CN' })).toEqual({
      locale: 'zh-CN',
    })
    expect(parseValue(USER_PREFERENCE_SCHEMAS.locale, { locale: 'en' })).toEqual({
      locale: 'en',
    })
    expect(safeParseValue(USER_PREFERENCE_SCHEMAS.locale, { locale: 'fr' }).ok).toBe(false)
    expect(safeParseValue(USER_PREFERENCE_SCHEMAS.locale, { locale: 'zh' }).ok).toBe(false)
  })
})
