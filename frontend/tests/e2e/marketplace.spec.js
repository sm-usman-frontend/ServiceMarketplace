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
  await expect(page.getByRole('heading', { name: 'Forgot password?' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Send code' })).toBeVisible()
})

test('account deletion page: guest ko login prompt, white screen nahi', async ({ page }) => {
  await page.goto('/account/delete')
  await expect(page.getByRole('heading', { name: 'Login', exact: true })).toBeVisible()
  await page.goto('/notification-preferences')
  await expect(page.getByRole('heading', { name: 'Login', exact: true })).toBeVisible()
  await page.goto('/media')
  await expect(page.getByRole('heading', { name: 'Login', exact: true })).toBeVisible()
})

test('login page accepts invalid credentials and shows clear feedback', async ({ page }) => {
  await page.goto('/login')
  await expect(page.getByRole('heading', { name: 'Login', exact: true })).toBeVisible()
  await page.getByLabel('Mobile / Email / Username').fill('03001230000')
  await page.getByLabel('Password', { exact: true }).fill('wrong-password')
  await page.locator('form').getByRole('button', { name: 'Login', exact: true }).click()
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
  await expect(page.getByText(/registered providers|koi registered provider nahi/i).first()).toBeVisible({ timeout: 15000 })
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

test('hero has Sign up and Login buttons (header mein nahi), password eye toggles visibility', async ({ page }) => {
  await page.goto('/')
  const header = page.locator('header')
  await expect(header.getByRole('link', { name: 'Sign up', exact: true })).toHaveCount(0)
  await expect(header.getByRole('link', { name: 'Login', exact: true })).toHaveCount(0)
  await expect(page.locator('.hero-auth-signup')).toBeVisible()
  await expect(page.locator('.hero-auth-login')).toBeVisible()
  await page.goto('/login')
  const password = page.getByLabel('Password', { exact: true })
  await password.fill('Secret12345')
  await expect(password).toHaveAttribute('type', 'password')
  await page.getByRole('button', { name: 'Show password' }).click()
  await expect(password).toHaveAttribute('type', 'text')
  await expect(password).toHaveValue('Secret12345')
  await page.getByRole('button', { name: 'Hide password' }).click()
  await expect(password).toHaveAttribute('type', 'password')
  await expect(page.getByRole('link', { name: 'Forgot password?' })).toBeVisible()
})

test('forgot password: demo code resets password and new password logs in', async ({ page, request }) => {
  const mobile = `0302${String(Date.now()).slice(-7)}`
  const register = await request.post('http://127.0.0.1:8000/api/v1/auth/register', {
    data: {
      name: 'Forgot Browser User', mobile, password: 'OldPassword123',
      password_confirmation: 'OldPassword123', role: 'customer', city: 'Lahore', consent: true,
    },
  })
  expect(register.ok()).toBeTruthy()
  await page.goto('/login')
  await page.getByRole('link', { name: 'Forgot password?' }).click()
  await expect(page.getByRole('heading', { name: 'Forgot password?' })).toBeVisible()
  await page.getByLabel('Mobile number').fill(mobile)
  await page.getByRole('button', { name: 'Send code' }).click()
  const demoNotice = page.getByText(/Demo mode/)
  await expect(demoNotice).toBeVisible()
  const code = (await demoNotice.textContent()).match(/\d{6}/)[0]
  // Ghalat code par wazeh message.
  await page.getByLabel('Enter the 6-digit code').fill(code === '000000' ? '111111' : '000000')
  await page.getByLabel('New password').fill('NewPassword123')
  await page.getByLabel('Confirm password').fill('NewPassword123')
  await page.getByRole('button', { name: 'Reset password' }).click()
  await expect(page.getByText(/Invalid or expired code/)).toBeVisible()
  // Sahi code se reset, phir naye password se login.
  await page.getByLabel('Enter the 6-digit code').fill(code)
  await page.getByRole('button', { name: 'Reset password' }).click()
  await expect(page.getByText(/Password reset successfully/)).toBeVisible()
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel('Mobile / Email / Username').fill(mobile)
  await page.getByLabel('Password', { exact: true }).fill('NewPassword123')
  await page.locator('form').getByRole('button', { name: 'Login', exact: true }).click()
  await expect(page).toHaveURL(/\/$/)
})

test('super admin logs in with username, panel sections, approve provider, change password', async ({ page, request }) => {
  // Local E2E admin seed: php artisan service-marketplace:create-super-admin --username=Admin07 ...
  const username = process.env.E2E_ADMIN_USERNAME || 'Admin07'
  const password = process.env.E2E_ADMIN_PASSWORD || 'E2EAdminPass123'
  const newPassword = 'E2EAdminPass456'
  // Pending provider pehle register karo taake approve test ho sake.
  const mobile = `0303${String(Date.now()).slice(-7)}`
  const registered = await request.post('http://127.0.0.1:8000/api/v1/auth/register', {
    data: {
      name: 'Panel Test Provider', mobile, password: 'StrongPassword123',
      password_confirmation: 'StrongPassword123', role: 'provider', city: 'Lahore',
      consent: true, category_slug: 'plumber', business_name: `Panel Plumbing ${mobile}`,
      description: 'Panel test', skills: ['Pipe Fitting'],
    },
  })
  expect(registered.ok()).toBeTruthy()
  await page.goto('/login')
  await page.getByLabel('Mobile / Email / Username').fill(username)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.locator('form').getByRole('button', { name: 'Login', exact: true }).click()
  await expect(page).toHaveURL(/\/admin$/)
  await expect(page.getByRole('button', { name: /Overview/ })).toBeVisible()
  await expect(page.getByText('Total users')).toBeVisible()
  await page.getByRole('button', { name: /Pending Providers/ }).click()
  const card = page.locator('article', { hasText: `Panel Plumbing ${mobile}` })
  await expect(card).toBeVisible()
  await card.getByRole('button', { name: 'Approve', exact: true }).click()
  await expect(card).toHaveCount(0)
  await page.getByRole('button', { name: /All Providers/ }).click()
  await expect(page.locator('article', { hasText: `Panel Plumbing ${mobile}` })).toBeVisible()
  // Panel se password change, phir naye password se login, phir wapas purana (rerun ke liye).
  await page.getByRole('button', { name: /My Account/ }).click()
  await page.getByLabel('Current password').fill(password)
  await page.getByLabel('New password').fill(newPassword)
  await page.getByLabel('Confirm password').fill(newPassword)
  await page.getByRole('button', { name: 'Change password' }).click()
  await expect(page.getByText(/Password changed/)).toBeVisible()
  await page.evaluate(() => localStorage.removeItem('token'))
  await page.goto('/login')
  await page.getByLabel('Mobile / Email / Username').fill(username)
  await page.getByLabel('Password', { exact: true }).fill(newPassword)
  await page.locator('form').getByRole('button', { name: 'Login', exact: true }).click()
  await expect(page).toHaveURL(/\/admin$/)
  await page.getByRole('button', { name: /My Account/ }).click()
  await page.getByLabel('Current password').fill(newPassword)
  await page.getByLabel('New password').fill(password)
  await page.getByLabel('Confirm password').fill(password)
  await page.getByRole('button', { name: 'Change password' }).click()
  await expect(page.getByText(/Password changed/)).toBeVisible()
})

test('admin route guard: login screen first, wrong password blocked, customer denied, logout locks again', async ({ page, request }) => {
  const username = process.env.E2E_ADMIN_USERNAME || 'Admin07'
  const password = process.env.E2E_ADMIN_PASSWORD || 'E2EAdminPass123'
  // 1) Baghair login /admin: sirf Admin Login screen, panel ka koi hissa nahi.
  await page.goto('/admin')
  await expect(page.getByRole('heading', { name: 'Admin Login' })).toBeVisible()
  await expect(page.getByLabel('Username')).toBeVisible()
  await expect(page.getByRole('button', { name: /Overview/ })).toHaveCount(0)
  await expect(page.getByText('Total users')).toHaveCount(0)
  await expect(page.getByText('Super Admin Panel')).toHaveCount(0)
  // 2) Ghalat password: error, panel nahi khulta.
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password', { exact: true }).fill('WrongAdminPass999')
  await page.locator('form').getByRole('button', { name: 'Login', exact: true }).click()
  await expect(page.getByText(/Wrong username or password/)).toBeVisible()
  await expect(page.getByRole('button', { name: /Overview/ })).toHaveCount(0)
  // 3) Sahi Super Admin credentials: panel khulta hai.
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.locator('form').getByRole('button', { name: 'Login', exact: true }).click()
  await expect(page.getByRole('button', { name: /Overview/ })).toBeVisible()
  await expect(page.getByText('Total users')).toBeVisible()
  // 4) Panel se logout: /admin dobara login screen mangta hai.
  await page.locator('.admin-sidebar').getByRole('button', { name: /Logout/ }).click()
  await expect(page.getByRole('heading', { name: 'Admin Login' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Overview/ })).toHaveCount(0)
  // 5) Customer login ke sath /admin: access denied, panel data nahi.
  const mobile = `0304${String(Date.now()).slice(-7)}`
  const registered = await request.post('http://127.0.0.1:8000/api/v1/auth/register', {
    data: {
      name: 'Guard Test Customer', mobile, password: 'StrongPassword123',
      password_confirmation: 'StrongPassword123', role: 'customer', city: 'Lahore', consent: true,
    },
  })
  expect(registered.ok()).toBeTruthy()
  await page.evaluate((token) => localStorage.setItem('token', token), (await registered.json()).token)
  await page.goto('/admin')
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Overview/ })).toHaveCount(0)
  await expect(page.getByText('Total users')).toHaveCount(0)
  // Switch account: logout karke admin login screen wapas.
  await page.getByRole('button', { name: /Logout and switch account/ }).click()
  await expect(page.getByRole('heading', { name: 'Admin Login' })).toBeVisible()
})

test('first-time Super Admin setup screen: Admin07 username, personal details prefilled nahi', async ({ page }) => {
  await page.route('**/api/v1/admin/setup-status', (route) =>
    route.fulfill({ json: { setup_required: true } }))
  await page.goto('/admin')
  await expect(page.getByRole('heading', { name: /Create your Super Admin/ })).toBeVisible()
  await expect(page.getByLabel('Username')).toHaveValue('Admin07')
  await expect(page.getByLabel('Email')).toHaveValue('')
  await expect(page.getByLabel('Mobile number')).toHaveValue('')
  await expect(page.getByRole('button', { name: 'Create Super Admin' })).toBeVisible()
  await expect(page.getByText('Super Admin Panel')).toHaveCount(0)
})

test('provider dashboard: dynamic stats, availability, profile edit; guest redirected to login', async ({ page, request }) => {
  test.setTimeout(180000)
  // Guest dashboard khole to login screen.
  await page.goto('/dashboard')
  await expect(page).toHaveURL(/\/login$/)

  const mobile = `0303${String(Date.now()).slice(-7)}`
  const register = await request.post('http://127.0.0.1:8000/api/v1/auth/register', {
    data: {
      name: 'Dashboard Provider', mobile, password: 'StrongPassword123',
      password_confirmation: 'StrongPassword123', role: 'provider', city: 'Lahore',
      province: 'Punjab', area: 'Johar Town', category_slug: 'plumber',
      business_name: 'Dashboard Plumbing', skills: ['Pipe Fitting'], experience_years: 4, consent: true,
    },
  })
  expect(register.ok()).toBeTruthy()

  await page.goto('/login')
  await page.getByLabel('Mobile / Email / Username').fill(mobile)
  await page.getByLabel('Password', { exact: true }).fill('StrongPassword123')
  await page.locator('form').getByRole('button', { name: 'Login', exact: true }).click()
  await expect(page).toHaveURL(/\/$/)
  await page.getByRole('link', { name: 'Dashboard' }).first().click()
  await expect(page.getByRole('heading', { name: 'Dashboard Plumbing' })).toBeVisible()
  const dismissPopup = async () => {
    for (let i = 0; i < 4; i += 1) {
      const popupOk = page.getByRole('button', { name: 'OK, understood' })
      const visible = await popupOk.waitFor({ state: 'visible', timeout: 2500 }).then(() => true).catch(() => false)
      if (!visible) break
      await popupOk.click()
      await page.waitForTimeout(300)
    }
  }
  await dismissPopup()
  await expect(page.getByText('Profile completeness')).toBeVisible()
  await expect(page.getByText(/Total requests|Kul requests/)).toBeVisible()
  // Pending approval wazeh dikhe.
  await expect(page.getByText(/waiting for Super Admin approval|Super Admin approval ki muntazir/)).toBeVisible()
  // Availability toggle.
  await dismissPopup()
  await page.getByRole('button', { name: 'Busy', exact: true }).click()
  await expect(page.getByText(/Profile saved|Profile save ho gayi/)).toBeVisible()
  // Profile edit: skill add karke save.
  await dismissPopup()
  await page.getByPlaceholder(/Type a skill|Skill likhein/).fill('Water Tank Cleaning')
  await page.getByRole('button', { name: /Add skill|Skill add karein/ }).click()
  await expect(page.locator('.dash-skill', { hasText: 'Water Tank Cleaning' })).toBeVisible()
  await dismissPopup()
  await page.getByRole('button', { name: /Save profile|Profile save karein/ }).scrollIntoViewIfNeeded()
  await dismissPopup()
  await page.getByRole('button', { name: /Save profile|Profile save karein/ }).click()
  await expect(page.getByText(/Profile saved|Profile save ho gayi/)).toBeVisible()
  await expect(page.locator('.dash-skill', { hasText: 'Water Tank Cleaning' })).toBeVisible({ timeout: 15000 })
})

test('round10 notifications: guest sees login prompt not white screen, registered user sees list', async ({ page, request }) => {
  await page.goto('/notifications')
  await expect(page.getByRole('heading', { name: 'Notifications' })).toBeVisible()
  await expect(page.getByText('Please login first')).toBeVisible()
  const mobile = `0301${String(Date.now()).slice(-7)}`
  const registered = await request.post('http://127.0.0.1:8000/api/v1/auth/register', {
    data: { name: 'Round10 Customer', mobile, password: 'StrongPassword123', password_confirmation: 'StrongPassword123', role: 'customer', city: 'Lahore', consent: true },
  })
  expect(registered.ok()).toBeTruthy()
  await page.evaluate((token) => localStorage.setItem('token', token), (await registered.json()).token)
  await page.goto('/notifications')
  await expect(page.getByRole('heading', { name: 'Notifications' })).toBeVisible()
  await expect(page.getByText(/Welcome to ServiceMarketplace|No notifications/)).toBeVisible()
})

test('round11 category background images: home cards and API image_url', async ({ page, request }) => {
  const response = await request.get('http://127.0.0.1:8000/api/v1/categories')
  expect(response.ok()).toBeTruthy()
  const categories = (await response.json()).data
  expect(categories.length).toBe(73)
  for (const category of categories) {
    expect(category.image_url, category.slug).toBeTruthy()
  }
  await page.goto('/')
  await page.getByRole('button', { name: /Show all/ }).click()
  const images = page.locator('.category-card img')
  await expect(images).toHaveCount(74) // All Services + 73 categories
  const sources = await images.evaluateAll((els) => els.map((el) => el.getAttribute('src')))
  expect(sources.filter((src) => src && src.includes('/images/categories/')).length).toBeGreaterThanOrEqual(73)
  await expect.poll(async () => images.evaluateAll((els) => els.every((el) => el.complete && el.naturalWidth > 0))).toBe(true)
})

test('round12 three dots menu, clean footer, verified providers section, unknown page', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Verified Providers/ })).toBeVisible()
  await expect(page.getByText(/Approved by Super Admin|No verified provider is live yet/)).toBeVisible()
  await page.getByRole('button', { name: 'More menu' }).click()
  const menu = page.getByRole('menu', { name: 'More menu' })
  for (const name of ['Find', 'Hire a Contractor', 'Office', 'Dashboard', 'Notifications', 'Become a Provider', 'Super Admin Panel', 'Sign up', 'Login']) {
    await expect(menu.getByRole('menuitem', { name, exact: true })).toBeVisible()
  }
  await menu.getByRole('menuitem', { name: 'Office', exact: true }).click()
  await expect(page.getByText('Office Coming Soon')).toBeVisible()
  const footer = page.locator('footer')
  await expect(footer.getByText(/© \d{4} ServiceMarketplace/)).toBeVisible()
  await expect(footer.getByRole('link', { name: 'Sign up', exact: true })).toBeVisible()
  await page.goto('/ye-page-nahi-hai')
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.locator('header').getByRole('button', { name: 'More menu' })).toBeVisible()
  await page.locator('header').getByRole('button', { name: 'More menu' }).click()
  await expect(page.getByRole('menu', { name: 'More menu' })).toBeVisible()
})

test('round13 regression: hero sign up/login, three-dots, footer, verified, mobile 390 no overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Sign up' }).first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Login' }).first()).toBeVisible()
  await page.getByRole('button', { name: /More|menu/i }).first().click()
  await expect(page.getByRole('link', { name: /Hire a Contractor|Contractor/i }).first()).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: /Popular Services/i })).toBeVisible()
  await expect(page.getByRole('heading', { name: /Verified Providers/i })).toBeVisible()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
})

test('round14: approved provider Verified + Registered dono mein, purana saved address web par saaf', async ({ page }) => {
  const provider = {
    id: 4242, business_name: 'Round14 Plumber', is_verified: true,
    category: 'Plumber', category_slug: 'plumber', category_image_url: '/images/categories/plumber.svg',
    city: 'Lahore', area: 'Fawara Chowk', province: 'Punjab',
    rating_average: 4.8, reviews_count: 3, skills: 'Plumber', availability_status: 'available',
  }
  await page.route('**/api/v1/providers**', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({ data: [provider], total: 1 }),
  }))
  await page.addInitScript(() => localStorage.setItem('apiBaseUrl', 'http://192.168.1.99:8000'))
  await page.goto('/')
  await expect(page.locator('.verified-section').getByText('Round14 Plumber')).toBeVisible()
  await expect(page.locator('.results-section').getByText('Round14 Plumber')).toBeVisible()
  await expect(page.locator('.verified-section').getByText('✓ Verified', { exact: true })).toBeVisible()
  await expect.poll(() => page.evaluate(() => localStorage.getItem('apiBaseUrl'))).toBeNull()
  await expect(page.locator('header').getByRole('link', { name: 'Sign up', exact: true })).toHaveCount(0)
  await expect(page.locator('.hero-auth-signup')).toBeVisible()
  await expect(page.locator('.hero-auth-login')).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
})
