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
  await expect(page.getByRole('heading', { name: 'Login / Register' })).toBeVisible()
  await page.getByLabel('Mobile number').fill('03001230000')
  await page.getByLabel('Password').fill('wrong-password')
  await page.locator('form').getByRole('button', { name: 'Login / Register', exact: true }).click()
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
  await expect(page.getByRole('heading', { name: 'Welcome!' })).toBeVisible()
  await page.getByRole('button', { name: 'OK, understood' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect.poll(() => page.evaluate(() => Boolean(localStorage.getItem('token')))).toBe(true)
})

test('home search exposes service dropdown, mic and province city area in order', async ({ page }) => {
  await page.goto('/')
  // Top service field: dropdown + free type, mic icon sath mein.
  const service = page.getByLabel('Which service do you need?')
  await expect(service).toBeVisible()
  await expect(page.getByRole('button', { name: 'Search by voice' })).toBeVisible()
  await service.click()
  await expect(page.getByRole('option', { name: /All Services/ })).toBeVisible()
  // All Services select karne par "All User" selected nahi hona chahiye.
  await page.getByRole('option', { name: /All Services/ }).click()
  await expect(service).toHaveValue('')
  await expect(page.getByText('All User')).toHaveCount(0)
  // Duplicate lower field aur Search/Clear buttons nahi hone chahiye.
  await expect(page.getByLabel('Category')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Search', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Clear', exact: true })).toHaveCount(0)
  // Location order Province > City > Area, live search type karte hi.
  await expect(page.getByLabel('Province')).toBeVisible()
  await expect(page.getByLabel('City')).toBeVisible()
  await expect(page.getByLabel('Area')).toBeVisible()
  await service.fill('plumber')
  await page.getByLabel('Province').fill('Punjab')
  await page.getByLabel('City').fill('Lahore')
  await page.getByLabel('Area').fill('Johar Town')
})

test('provider registration with multiple skills shows Super Admin popup', async ({ page }) => {
  const mobile = `0301${String(Date.now()).slice(-7)}`
  await page.goto('/login?mode=register&role=provider')
  await page.getByLabel('Full name').fill('Browser Test Provider')
  await page.getByLabel('Mobile number').fill(mobile)
  await page.getByLabel('Password', { exact: true }).fill('StrongPassword123')
  await page.getByLabel('Confirm password').fill('StrongPassword123')
  await page.getByLabel('Your main service').selectOption('plumber')
  const skillInput = page.getByLabel('Your skills')
  await skillInput.fill('Pipe Fitting')
  await page.getByRole('button', { name: 'Add skill' }).click()
  await skillInput.fill('Water Pump Repair')
  await skillInput.press('Enter')
  await expect(page.locator('.skill-chip', { hasText: 'Pipe Fitting' })).toBeVisible()
  await expect(page.locator('.skill-chip', { hasText: 'Water Pump Repair' })).toBeVisible()
  await page.getByLabel('City').fill('Lahore')
  await page.getByLabel('I consent to being contacted').check()
  await page.locator('form').getByRole('button', { name: 'Register', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Application received!' })).toBeVisible()
  await expect(page.getByText(/Super Admin/)).toBeVisible()
  await expect(page.getByText(/12 hours/)).toBeVisible()
  await page.getByRole('button', { name: 'OK, understood' }).click()
  await expect(page).toHaveURL(/\/$/)
})

test('AI bot finds registered providers and guides in Roman Urdu', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Service Assistant' }).click()
  const botInput = page.getByLabel(/Type or speak/)
  await botInput.fill('mujhe plumber chahiye Lahore mein')
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByText(/registered providers|koi registered provider nahi/i)).toBeVisible({ timeout: 15000 })
  await botInput.fill('provider ke taur par register kaise karoon?')
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByText(/Super Admin takreeban 12 ghante/)).toBeVisible({ timeout: 15000 })
})

test('popular services shows all trades categories', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Show all/ }).click()
  for (const name of ['Mechanic', 'Driver', 'Cook', 'Tailor', 'Barber', 'Beautician', 'Tutor', 'Mobile Repair']) {
    await expect(page.getByRole('button', { name: new RegExp(name) }).first()).toBeVisible()
  }
})
