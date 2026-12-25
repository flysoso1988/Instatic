import { expect, test } from '@playwright/test'

test('ACCOUNT-006: admin language switches in place and persists', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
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

  // Reload proves the preference persisted and the boot path keeps the locale.
  await page.reload()
  await expect(page.getByRole('heading', { name: '账号', level: 1 })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.lang)).toBe('zh-CN')

  // Restore English so later scenarios keep the expected owner state.
  await page.getByTestId('account-language-select').click()
  await page.getByRole('option', { name: 'English' }).click()
  await expect(page.getByRole('heading', { name: 'Account', level: 1 })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Account', level: 1 })).toBeVisible()

  expect(errors).toEqual([])
})
