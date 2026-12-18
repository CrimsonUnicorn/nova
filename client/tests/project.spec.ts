import { expect, test, type Page } from '@playwright/test'

const owner = { id: 'owner-id', name: 'Owner', email: 'owner@example.com' }
const member = { id: 'member-id', name: 'Member', email: 'member@example.com' }
const project = { _id: 'project-id', name: 'Shared project', owner: owner.id, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' }
const task = { _id: 'task-id', title: 'Existing task', project: project._id, status: 'completed', priority: 'medium', createdAt: project.createdAt, updatedAt: project.updatedAt }

async function mockProject(page: Page, user = owner) {
  await page.addInitScript(() => localStorage.setItem('nova_token', 'test-token'))
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort())
  await page.route('https://fonts.gstatic.com/**', (route) => route.abort())
  await page.route('**/api/auth/me', (route) => route.fulfill({ json: { user } }))
  await page.route('**/api/projects', (route) => route.fulfill({ json: { projects: [project] } }))
  await page.route('**/api/projects/project-id', (route) => route.fulfill({ json: { project } }))
  await page.route('**/api/projects/project-id/members', (route) => route.fulfill({ json: [{ _id: member.id, name: member.name, email: member.email }] }))
  await page.route('**/api/tasks/projects/project-id', (route) => route.fulfill({ json: { tasks: [task] } }))
}

test.use({ timezoneId: 'America/Los_Angeles' })

test('same-day task creation and status updates keep progress in sync', async ({ page }) => {
  await mockProject(page)
  const today = await page.evaluate(() => {
    // The page is still blank, but the browser timezone is already configured.
    const date = new Date()
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
  })
  const newTask = { ...task, _id: 'new-task', title: 'New task', status: 'todo', dueDate: today + 'T00:00:00Z' }
  await page.route('**/api/tasks', async (route) => {
    expect(route.request().postDataJSON().dueDate).toBe(today)
    await route.fulfill({ status: 201, json: { task: newTask } })
  })
  await page.route('**/api/tasks/new-task', (route) => route.fulfill({ json: { task: { ...newTask, status: 'completed' } } }))

  await page.goto('/projects/project-id')
  const progress = page.getByRole('progressbar')
  await expect(progress).toHaveAttribute('aria-valuenow', '100')
  await page.getByLabel('Title', { exact: true }).fill('New task')
  await page.getByLabel('Due Date', { exact: true }).fill(today)
  await page.getByRole('button', { name: 'Create Task', exact: true }).click()
  await expect(progress).toHaveAttribute('aria-valuenow', '50')
  const formattedDate = await page.evaluate((value) => new Date(value).toLocaleDateString(undefined, { timeZone: 'UTC' }), newTask.dueDate)
  await expect(page.getByText('Due: ' + formattedDate)).toBeVisible()
  await page.getByLabel('Status for New task').selectOption('completed')
  await expect(progress).toHaveAttribute('aria-valuenow', '100')
})

test('older member search responses do not replace more recent results', async ({ page }) => {
  await mockProject(page)
  const delayed = Promise.withResolvers<void>()
  await page.route('**/api/users?search=*', async (route) => {
    const query = new URL(route.request().url()).searchParams.get('search')
    if (query === 'old') {
      await delayed.promise
      await route.fulfill({ json: { users: [{ id: 'old', name: 'Old Result', email: 'old@example.com' }] } })
    } else {
      await route.fulfill({ json: { users: [{ id: 'new', name: 'New Result', email: 'new@example.com' }] } })
    }
  })
  try {
    await page.goto('/projects/project-id')
    const field = page.getByRole('textbox', { name: 'Search team members by name or email' })
    const requested = page.waitForRequest('**/api/users?search=old')
    await field.fill('old')
    await requested
    await field.fill('new')
    await expect(page.getByText('New Result')).toBeVisible()
    const response = page.waitForResponse('**/api/users?search=old')
    delayed.resolve()
    await (await response).finished()
    await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
    await expect(page.getByText('New Result')).toBeVisible()
    await expect(page.getByText('Old Result')).toHaveCount(0)
  } finally {
    delayed.resolve()
  }
})

test('shared projects appear for members without exposing owner controls', async ({ page }) => {
  await mockProject(page, member)
  await page.goto('/projects')
  await page.getByRole('link', { name: /Shared project/ }).click()
  await expect(page.getByRole('heading', { name: 'Shared project' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Delete Project' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Add Member' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Remove', exact: true })).toHaveCount(0)
  await expect(page.getByLabel('Assignee for Existing task')).toBeDisabled()
  await expect(page.getByLabel('Status for Existing task')).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Create Task' })).toBeEnabled()
})
