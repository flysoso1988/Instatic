import { expect, test } from '@playwright/test'
import { ANONYMOUS_STATE } from './helpers/constants'

test('ACCOUNT-006: admin language switches in place and persists', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (msg) => {
    // Workspace streams and row loads log an expected abort error when
    // navigating away before their request finishes; ignore only that noise.
    const text = msg.text()
    if (
      msg.type() === 'error' &&
      !text.includes('mcp-workspace-bridge') &&
      !(text.includes('[data-workspace] Failed to load rows') && text.includes('Failed to fetch'))
    ) {
      errors.push(text)
    }
  })

  await page.goto('/admin/account')
  await expect(page.getByRole('heading', { name: 'Account', level: 1 })).toBeVisible()

  const languageSelect = page.getByTestId('account-language-select')
  await expect(languageSelect).toHaveValue('English')
  await languageSelect.click()
  await page.getByRole('option', { name: '简体中文' }).click()

  await expect(page.getByRole('heading', { name: '账号', level: 1 })).toBeVisible()
  await expect(page.getByTestId('account-language-row')).toContainText('界面语言')
  await expect(page.getByText('界面语言已更新。')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.lang)).toBe('zh-CN')

  // Shell navigation and account tabs switch with the locale.
  await expect(page.getByRole('navigation', { name: '管理后台分区' })).toContainText('仪表盘')
  await expect(page.getByRole('tab', { name: '活跃设备' })).toBeVisible()
  await expect(page.getByRole('tab', { name: '登录记录' })).toBeVisible()

  // Dashboard shell and first-party widget copy resolve in Chinese.
  await page.getByRole('link', { name: '仪表盘' }).click()
  await expect(page.getByRole('heading', { name: '概览', level: 2 })).toBeVisible()
  await expect(page.getByRole('button', { name: '自定义' })).toBeVisible()
  await expect(page.getByRole('button', { name: '打开站点编辑器' })).toBeVisible()
  await expect(page.getByText('已发布', { exact: true }).first()).toBeVisible()

  // Workspace bodies render Chinese copy too.
  await page.goto('/admin/content')
  await expect(page.locator('[aria-label="内容资源管理器"]').first()).toBeVisible()
  await page.goto('/admin/data')
  await expect(page.getByText('数据表', { exact: true }).first()).toBeVisible()
  await page.goto('/admin/media')
  await expect(page.getByText('媒体库', { exact: true }).first()).toBeVisible()
  await page.goto('/admin/users')
  await expect(page.getByRole('tab', { name: '管理员用户' })).toBeVisible()
  await page.goto('/admin/plugins')
  await expect(page.getByRole('heading', { name: '插件', level: 1 })).toBeVisible()
  await page.goto('/admin/ai')
  await expect(page.getByRole('tab', { name: '默认设置' })).toBeVisible()
  await page.goto('/admin/email')
  await expect(page.getByRole('tab', { name: '连接器' })).toBeVisible()

  // Spotlight command palette resolves its chrome and placeholder in Chinese.
  await page.goto('/admin/account')
  await expect(page.getByRole('heading', { name: '账号', level: 1 })).toBeVisible()
  await page.keyboard.press('Control+k')
  const palette = page.getByRole('dialog', { name: '命令面板' })
  await expect(palette).toBeVisible()
  await expect(palette.getByRole('combobox')).toHaveAttribute('placeholder', '输入命令或搜索…')
  await page.keyboard.press('Escape')
  await expect(palette).toBeHidden()

  // Site editor chrome, layers tree and module picker resolve in Chinese.
  await page.goto('/admin/site')
  await expect(page.getByTestId('canvas-root')).toBeVisible({ timeout: 20_000 })
  await expect(page.getByTestId('left-sidebar')).toBeVisible()
  await expect(page.getByRole('tree', { name: '页面元素树' })).toBeVisible()
  await page.getByTestId('canvas-notch-add-btn').click()
  const modulePicker = page.getByRole('dialog', { name: '添加到画布' })
  await expect(modulePicker).toBeVisible()
  await expect(modulePicker.getByPlaceholder('搜索所有模块、布局和组件...')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(modulePicker).toBeHidden()

  // Reload proves the preference persisted and the boot path keeps the locale.
  await page.goto('/admin/account')
  await expect(page.getByRole('heading', { name: '账号', level: 1 })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: '账号', level: 1 })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.lang)).toBe('zh-CN')

  // Restore English so later scenarios keep the expected owner state.
  await page.getByTestId('account-language-select').click()
  await page.getByRole('option', { name: 'English' }).click()
  await expect(page.getByRole('heading', { name: 'Account', level: 1 })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Account', level: 1 })).toBeVisible()

  // Signed-out screens pick up the cached locale before first paint.
  const freshContext = await page.context().browser()!.newContext({ storageState: ANONYMOUS_STATE })
  await freshContext.addInitScript(() => {
    localStorage.setItem('instatic.admin.locale', 'zh-CN')
  })
  const freshPage = await freshContext.newPage()
  await freshPage.goto('/admin/site')
  await expect(freshPage.getByRole('heading', { name: '管理员登录', level: 1 })).toBeVisible()
  await expect(freshPage.getByRole('button', { name: '登录' })).toBeVisible()
  await expect(freshPage.getByRole('button', { name: '忘记密码？' })).toBeVisible()
  expect(await freshPage.evaluate(() => document.documentElement.lang)).toBe('zh-CN')
  await freshContext.close()

  expect(errors).toEqual([])
})
