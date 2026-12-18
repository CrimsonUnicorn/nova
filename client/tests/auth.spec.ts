import { expect, test, type Page } from '@playwright/test'

const restoredUser = { id: 'old-id', name: 'Old User', email: 'old@example.com' }
const newUser = { id: 'new-id', name: 'New User', email: 'new@example.com' }

async function submitLogin(page: Page) {
  await page.getByLabel('Email', { exact: true }).fill(newUser.email)
  await page.getByLabel('Password', { exact: true }).fill('test-password')
  await page.getByRole('button', { name: 'Login', exact: true }).click()
}

async function expectDashboard(page: Page) {
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible()
}

async function mockSuccessfulLogin(page: Page) {
  await page.route('**/api/auth/login', async (route) => {
    expect(route.request().postDataJSON()).toEqual({
      email: newUser.email,
      password: 'test-password',
    })
    await route.fulfill({ json: { message: 'Login successful', token: 'new-token', user: newUser } })
  })
}

async function seedToken(page: Page, token: string) {
  await page.addInitScript((value) => localStorage.setItem('nova_token', value), token)
}

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort())
  await page.route('https://fonts.gstatic.com/**', (route) => route.abort())
  await page.route('**/api/projects', (route) => route.fulfill({ json: { projects: [] } }))
})

test('successful login reaches the dashboard and restores the session on reload', async ({ page }) => {
  await mockSuccessfulLogin(page)
  await page.route('**/api/auth/me', async (route) => {
    expect(route.request().headers().authorization).toBe('Bearer new-token')
    await route.fulfill({ json: { user: newUser } })
  })

  await page.goto('/login')
  const projectsRequest = page.waitForRequest('**/api/projects')
  await submitLogin(page)
  await expectDashboard(page)
  expect((await projectsRequest).headers().authorization).toBe('Bearer new-token')
  expect(await page.evaluate(() => localStorage.getItem('nova_token'))).toBe('new-token')

  await page.reload()
  await expectDashboard(page)
})

test('an authenticated user visiting the login page goes directly to the dashboard', async ({ page }) => {
  await seedToken(page, 'old-token')
  await page.route('**/api/auth/me', (route) => route.fulfill({ json: { user: restoredUser } }))

  await page.goto('/login')
  await expectDashboard(page)
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toHaveCount(0)
})

test('invalid credentials keep the user on the login page', async ({ page }) => {
  await page.route('**/api/auth/login', (route) => route.fulfill({
    status: 401,
    json: { message: 'Invalid email or password' },
  }))

  await page.goto('/login')
  await submitLogin(page)
  await expect(page.getByText('Invalid email or password')).toBeVisible()
  await expect(page).toHaveURL(/\/login$/)
  expect(await page.evaluate(() => localStorage.getItem('nova_token'))).toBeNull()
})

test('unauthenticated dashboard access redirects to login', async ({ page }) => {
  await page.goto('/dashboard')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
})

test('an expired session clears the token and redirects to login', async ({ page }) => {
  await seedToken(page, 'expired-token')
  await page.route('**/api/auth/me', (route) => route.fulfill({
    status: 401,
    json: { message: 'Invalid or expired token' },
  }))

  await page.goto('/dashboard')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('nova_token'))).toBeNull()
})

test('login waits for an existing session check before allowing a new sign-in', async ({ page }) => {
  await seedToken(page, 'expired-token')
  await mockSuccessfulLogin(page)
  const delayed = Promise.withResolvers<void>()
  await page.route('**/api/auth/me', async (route) => {
    await delayed.promise
    await route.fulfill({ status: 401, json: { message: 'Invalid or expired token' } })
  })

  try {
    await page.goto('/login')
    await expect(page.getByRole('status')).toContainText('Loading workspace...')
    await expect(page.getByRole('button', { name: 'Login', exact: true })).toHaveCount(0)
    delayed.resolve()
    await submitLogin(page)
    await expectDashboard(page)
    expect(await page.evaluate(() => localStorage.getItem('nova_token'))).toBe('new-token')
  } finally {
    delayed.resolve()
  }
})

for (const staleResponse of ['success', 'failure'] as const) {
  test(`a stale session ${staleResponse} cannot ${staleResponse === 'success' ? 'undo logout' : 'clear a new login'}`, async ({ page }) => {
    await seedToken(page, 'old-token')
    await mockSuccessfulLogin(page)

    // The development server runs the provider in Strict Mode, producing two
    // restoration requests. Hold the first response until after auth changes.
    const delayed = Promise.withResolvers<void>()
    let checks = 0
    await page.route('**/api/auth/me', async (route) => {
      checks += 1
      if (checks === 1) {
        await delayed.promise
        if (staleResponse === 'failure') {
          await route.fulfill({ status: 401, json: { message: 'Invalid or expired token' } })
          return
        }
      }
      await route.fulfill({ json: { user: restoredUser } })
    })

    try {
      await page.goto('/dashboard')
      await expectDashboard(page)
      expect(checks).toBe(2)
      await page.getByRole('button', { name: 'Logout', exact: true }).click()
      await expect(page).toHaveURL(/\/login$/)
      await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()

      if (staleResponse === 'failure') {
        await submitLogin(page)
        await expectDashboard(page)
      }

      const responsePromise = page.waitForResponse('**/api/auth/me')
      delayed.resolve()
      await (await responsePromise).finished()
      // Allow the fetch handler and React rendering to finish processing it.
      await page.evaluate(() => new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      }))

      if (staleResponse === 'success') {
        await expect(page).toHaveURL(/\/login$/)
        await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
        expect(await page.evaluate(() => localStorage.getItem('nova_token'))).toBeNull()
      } else {
        await expectDashboard(page)
        expect(await page.evaluate(() => localStorage.getItem('nova_token'))).toBe('new-token')
      }
    } finally {
      delayed.resolve()
    }
  })
}
