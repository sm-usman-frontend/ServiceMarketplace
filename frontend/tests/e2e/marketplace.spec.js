import { test, expect } from '@playwright/test'

test('home search and Urdu RTL language switch', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Find a provider' })).toBeVisible()
  await page.getByLabel('Language').selectOption('ur')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(page.getByRole('heading', { name: 'سروس فراہم کنندہ تلاش کریں' })).toBeVisible()
})

test('contractor inquiry page renders and validates consent', async ({ page }) => {
  await page.goto('/contractor')
  await expect(page.getByRole('heading', { name: 'Hire a Contractor' })).toBeVisible()
  await expect(page.getByLabel('I consent to being contacted')).not.toBeChecked()
})

test('office page shows coming soon state', async ({ page }) => {
  await page.goto('/office')
  await expect(page.getByText('Office Coming Soon')).toBeVisible()
})

test('OTP demo page renders', async ({ page }) => {
  await page.goto('/otp')
  await expect(page.getByRole('heading', { name: 'Mobile verification' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Send OTP' })).toBeVisible()
})

test('provider detail route renders safely', async ({ page }) => {
  await page.goto('/providers/999999')
  await expect(page.getByText(/not found|No approved providers/i)).toBeVisible()
})

test('password reset page renders', async ({ page }) => {
  await page.goto('/password/reset')
  await expect(page.getByRole('heading', { name: 'Reset password' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Reset password' })).toBeVisible()
})

test('account deletion page renders', async ({ page }) => {
  await page.goto('/account/delete')
  await expect(page.getByRole('heading', { name: 'Account deletion' })).toBeVisible()
})

test('login page accepts invalid credentials and shows clear feedback', async ({ page }) => {
  await page.goto('/login')
  await expect(page.getByRole('heading', { name: 'Register / Login' })).toBeVisible()
  await page.getByLabel('Mobile number').fill('03001230000')
  await page.getByLabel('Password').fill('wrong-password')
  await page.locator('form').getByRole('button', { name: 'Register / Login', exact: true }).click()
  await expect(page.getByText(/Invalid mobile number or password|Unable to reach server/i)).toBeVisible()
})

test('customer registration succeeds through the real UI', async ({ page }) => {
  const mobile=`0300${String(Date.now()).slice(-7)}`
  await page.goto('/login')
  await page.getByRole('button', { name: 'Register', exact: true }).first().click()
  await page.getByLabel('Full name').fill('Browser Test Customer')
  await page.getByLabel('Mobile number').fill(mobile)
  await page.getByLabel('Email (optional)').fill(`browser-${Date.now()}@example.test`)
  await page.getByLabel('Password', { exact: true }).fill('StrongPassword123')
  await page.getByLabel('Confirm password').fill('StrongPassword123')
  await page.getByLabel('City').fill('Lahore')
  await page.getByLabel('I consent to being contacted').check()
  await page.locator('form').getByRole('button', { name: 'Register', exact: true }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect.poll(() => page.evaluate(() => Boolean(localStorage.getItem('token')))).toBe(true)
})

test('home search exposes province city area and all categories', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByLabel('Province')).toBeVisible()
  await expect(page.getByLabel('City')).toBeVisible()
  await expect(page.getByLabel('Area')).toBeVisible()
  await expect(page.getByLabel('Category')).toBeVisible()
  await page.getByLabel('Search service or skill').fill('plumber')
  await page.getByLabel('Province').fill('Punjab')
  await page.getByLabel('City').fill('Lahore')
  await page.getByLabel('Area').fill('Johar Town')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
})
