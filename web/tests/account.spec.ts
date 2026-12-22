import { expect, test, type Page } from '@playwright/test'
import { neon } from '@neondatabase/serverless'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'

// Signs in for real against a Neon branch made for testing. Codes are stored hashed, so the test writes the hash of a code it knows.
const env = existsSync('.env.local') ? Object.fromEntries(readFileSync('.env.local', 'utf8').split('\n').filter(l => l.includes('=')).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim().replace(/^"|"$/g, '')])) : {}
test.skip(!env.DATABASE_URL || !!process.env.SITE, 'needs a test database in .env.local')
const sample = `public/demo/${existsSync('public/demo/samples.json') ? JSON.parse(readFileSync('public/demo/samples.json', 'utf8'))[4].photo.split('/').pop() : ''}`

const note = (page: Page) => page.locator('.toast')
async function signIn(page: Page, email: string) {
  const sql = neon(env.DATABASE_URL); await sql`delete from requests`
  await page.getByLabel('Email').fill(email); await page.getByRole('button', { name: 'Email me a code' }).click(); await expect(page.getByText(`Code sent to ${email}`)).toBeVisible({ timeout: 15_000 }); await expect(page.getByLabel('6-digit code')).toBeFocused()
  await sql`update neon_auth.verification set value = ${createHash('sha256').update('482913').digest('base64url') + ':0'} where identifier = ${'sign-in-otp-' + email}`
  // the sixth number signs you in, without pressing the button
  await page.getByLabel('6-digit code').fill('111111'); await expect(page.getByRole('alert')).toContainText('not right', { timeout: 15_000 }); await expect(note(page)).toHaveCount(0) // nothing covers the form
  await page.getByLabel('6-digit code').fill('482913'); await expect(note(page)).toContainText('You’re signed in', { timeout: 15_000 }); await expect(page.getByText('Signed in as')).toBeInViewport()
}

test('a missing pet saved in an account is found on another device, and stops being found once home', async ({ page, browser }, info) => {
  test.setTimeout(120_000)
  const email = `pulang-test-${info.project.name}@example.com`; await neon(env.DATABASE_URL)`delete from pets where owner in (select id::text from neon_auth."user" where email = ${email})`
  await page.goto('/#/pets'); await page.setInputFiles('input[type=file] >> nth=0', sample); await expect(page.getByRole('button', { name: 'Remove photo 1' })).toBeVisible({ timeout: 40_000 })
  await page.getByLabel('Name').fill('Domino'); await page.getByText('Dog', { exact: true }).click(); await page.getByRole('button', { name: 'Save pet' }).click(); await expect(page.getByRole('heading', { name: 'Domino' })).toBeVisible()
  await signIn(page, email); await expect(note(page)).toContainText('Domino is now saved in your account'); await expect(page.locator('.me.in')).toBeVisible()
  await page.getByRole('button', { name: 'Report missing' }).click(); await expect(page.getByRole('heading', { name: 'Domino is missing' })).toBeVisible(); await expect(note(page)).toContainText('Anyone who checks a photo can now find Domino')
  await page.reload(); await expect(page.getByRole('heading', { name: 'Domino is missing' })).toBeVisible(); await expect(page.getByText('Signed in as')).toBeVisible()

  const other = await (await browser.newContext(info.project.use)).newPage(), found = other.locator('.versus-info h2')
  await other.goto(`${info.project.use.baseURL}/#/check?sample=4`); await expect(found).toHaveText('Domino', { timeout: 40_000 })
  await page.getByRole('button', { name: 'Domino is home' }).click(); await expect(page.getByRole('button', { name: 'Report missing' })).toBeVisible(); await expect(note(page)).toContainText('Welcome home, Domino!')
  await other.goto('about:blank'); await other.goto(`${info.project.use.baseURL}/#/check?sample=4`); await expect(other.locator('.results h1')).toBeVisible({ timeout: 40_000 }); await expect(found.filter({ hasText: 'Domino' })).toHaveCount(0)

  page.on('dialog', d => d.accept()); await page.getByRole('button', { name: 'Remove' }).click(); await expect(page.getByRole('heading', { name: 'Domino' })).toHaveCount(0); await expect(note(page)).toContainText('Domino was removed')
  await page.getByRole('button', { name: 'Sign out' }).click(); await expect(page.getByLabel('Email')).toBeVisible(); await expect(note(page)).toContainText('You’re signed out')
})

test('a pet that cannot be moved into the account is kept, and the owner is told', async ({ page }, info) => {
  test.setTimeout(120_000)
  await page.route('**/api/pets', r => r.request().method() === 'POST' ? r.fulfill({ status: 400, json: { error: 'This demo is full.' } }) : r.continue())
  await page.goto('/#/pets'); await page.setInputFiles('input[type=file] >> nth=0', sample); await expect(page.getByRole('button', { name: 'Remove photo 1' })).toBeVisible({ timeout: 40_000 })
  await page.getByLabel('Name').fill('Domino'); await page.getByRole('button', { name: 'Save pet' }).click(); await expect(page.getByRole('heading', { name: 'Domino' })).toBeVisible()
  await signIn(page, `pulang-kept-${info.project.name}@example.com`); await expect(page.getByRole('alert')).toContainText('Domino could not be moved to your account. This demo is full.')
  await page.getByRole('button', { name: 'Sign out' }).click(); await expect(page.getByRole('heading', { name: 'Domino' })).toBeVisible()
})

test('when the shared list is down, the check still works and says so', async ({ page }) => {
  await page.route('**/api/search', r => r.abort()); await page.goto('/#/check?sample=4')
  await expect(page.locator('.results h1')).toHaveText('No good match yet', { timeout: 40_000 }); await expect(page.getByText('We could not reach the shared list')).toBeVisible()
})
