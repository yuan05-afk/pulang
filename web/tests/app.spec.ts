import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

const demo = (f: string) => `public/demo/${f}`
const sample = (k: number) => demo(JSON.parse(readFileSync(demo('samples.json'), 'utf8'))[k].photo.split('/').pop())
const top = (page: Page) => page.locator('.versus-info h2'), note = (page: Page) => page.locator('.toast'), slow = { timeout: 40_000 }

test('website fingerprints match the ones made in Python', async ({ page }) => {
  test.skip(!!process.env.SITE, 'reads the source files, so it needs the development server')
  await page.goto('/')
  const gaps = await page.evaluate(async () => {
    const path = '/src/lib/model.ts', { fingerprint } = await import(path)
    const rows = await (await fetch('/demo/parity.json')).json() as { file: string; vector: number[] }[], out: number[] = []
    for (const r of rows) { const { vector } = await fingerprint(await createImageBitmap(await (await fetch('/demo/' + r.file)).blob())); out.push(r.vector.reduce((s, x, i) => s + x * vector[i], 0)) }
    return out
  })
  console.log('agreement', gaps.map(x => x.toFixed(4)).join(' '))
  for (const g of gaps) expect(g).toBeGreaterThan(0.98)
})

test('a finder uploads a new photo, sees the pet and tells the owner', async ({ page }) => {
  await page.goto('/#/check'); await page.setInputFiles('#photo', sample(0))
  await expect(page.getByRole('heading', { name: 'Looking closely' })).toBeVisible()
  await expect(top(page)).toHaveText('Mimi', slow)
  await page.getByRole('button', { name: 'Tell Mimi’s owner' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('has been told'); await expect(page.getByText('Simulated: no real message')).toBeVisible()
  await expect(page.getByText('That looks just like Mimi!')).toBeVisible()
})

for (const [i, name] of ['Mimi', 'Hitam', 'Oyen', 'Putih'].entries()) test(`the sample photo of ${name} finds ${name} first`, async ({ page }) => {
  await page.goto(`/#/check?sample=${i}`); await expect(top(page)).toHaveText(name, slow)
})

test('the mistake we show on How it works is a real one', async ({ page }) => {
  await page.goto('/#/how'); await page.getByRole('link', { name: 'See a photo it gets wrong' }).click()
  await expect(page.locator('.results h1')).toBeVisible(slow); await expect(top(page).filter({ hasText: 'Putih' })).toHaveCount(0)
})

test('a pet nobody reported gets no good match', async ({ page }) => {
  await page.goto('/#/check?sample=4'); await expect(page.locator('.results h1')).toHaveText('No good match yet', slow); await expect(top(page)).toHaveCount(0)
})

test('bad files get a clear message', async ({ page }) => {
  await page.goto('/#/check')
  await page.setInputFiles('#photo', { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') }); await expect(page.getByRole('alert')).toContainText('Please choose a photo')
  await page.setInputFiles('#photo', { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a photo') }); await expect(page.getByRole('alert')).toContainText('could not open')
  const blank = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 300; c.getContext('2d')!.fillRect(0, 0, 300, 300); return c.toDataURL('image/png').split(',')[1] })
  await page.setInputFiles('#photo', { name: 'b.png', mimeType: 'image/png', buffer: Buffer.from(blank, 'base64') }); await expect(page.getByRole('alert')).toContainText('blank or very dark')
})

test('an owner adds a pet, reports it missing, and a finder finds it', async ({ page }) => {
  await page.goto('/#/pets'); await page.setInputFiles('input[type=file] >> nth=0', sample(4))
  await expect(page.getByRole('button', { name: 'Remove photo 1' })).toBeVisible(slow)
  await page.getByLabel('Name').fill('Domino'); await expect(page.locator('.tag h2')).toHaveText('Domino')
  await page.getByText('Dog', { exact: true }).click(); await page.getByRole('button', { name: 'Save pet' }).click(); await expect(note(page)).toContainText('Domino is saved')
  await page.getByRole('button', { name: 'Report missing' }).click(); await expect(page.getByRole('heading', { name: 'Domino is missing' })).toBeVisible()
  await expect(note(page)).toContainText('Only this browser can find Domino so far'); await note(page).getByRole('link', { name: 'Sign in' }).click(); await expect(page.getByLabel('Email')).toBeFocused()
  await page.reload(); await expect(page.getByRole('heading', { name: 'Domino is missing' })).toBeVisible()
  await page.goto('/#/check?sample=4'); await expect(top(page)).toHaveText('Domino', slow)
})

test('Sign in in the menu leads straight to the email box, from any page', async ({ page }) => {
  for (const r of ['', 'check', 'pets']) { await page.goto('/#/' + r); await page.locator('.bar').getByRole('link', { name: 'Sign in' }).click(); await expect(page.getByLabel('Email')).toBeFocused(); await expect(page.getByLabel('Email')).toBeInViewport() }
})

test('the first check shows how far the download is', async ({ page }) => {
  await page.route('**/photo-check.onnx*', async r => { await new Promise(f => setTimeout(f, 4000)); await r.continue() })
  await page.goto('/#/check?sample=0'); await expect(page.locator('.steps .num')).toHaveText(/^[1-9]\d?%$/, slow); await expect(top(page)).toHaveText('Mimi', slow)
})

test('membership is clearly simulated and can be cancelled', async ({ page }) => {
  await page.goto('/#/join'); await expect(page.getByText('Simulated payment')).toBeVisible()
  await page.getByText('Neutering for stray cats').click(); await expect(page.locator('.paper')).toContainText('14 members like you neuter a stray cat')
  await page.getByRole('button', { name: 'Start membership' }).click()
  await expect(page.getByText('No money moved')).toBeInViewport(); await expect(page.locator('.paper')).toContainText('RM9.00')
  await page.getByRole('button', { name: 'Cancel membership' }).click(); await expect(page.getByRole('button', { name: 'Start membership' })).toBeVisible(); await expect(note(page)).toContainText('Membership cancelled')
  await page.locator('#owners').fill('200'); await expect(page.locator('.big output')).toHaveText('RM1,800'); await expect(page.locator('.buys li')).toHaveText(['36dogs fed for a month', '36pets vaccinated', '15stray cats neutered'])
})

test('pets talk when you point at them or tap them, inside the screen', async ({ page, isMobile }) => {
  await page.goto('/#/'); const pet = page.locator('.picks .talk').nth(1), says = pet.locator('.bubble')
  await pet.scrollIntoViewIfNeeded(); await expect(pet).not.toHaveAttribute('data-open')
  if (isMobile) await page.locator('.meadow .kitten').tap(); else await pet.hover()
  const open = isMobile ? page.locator('.meadow .kitten .bubble') : says
  await expect(open).toHaveCSS('opacity', '1'); await expect(open).not.toBeEmpty()
  const b = (await open.boundingBox())!, w = page.viewportSize()!.width; expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(w)
})

test('the story on How it works follows the scroll and never skips to nothing', async ({ page }) => {
  await page.goto('/#/how'); await expect(page.locator('.stage .s-cut')).toBeAttached()
  for (const i of [3, 0, 2, 1]) {
    await page.evaluate(i => { const r = document.querySelectorAll('.tale li')[i].getBoundingClientRect(); scrollBy(0, r.top + r.height / 2 - innerHeight * .5) }, i)
    await expect(page.locator('.stage')).toHaveAttribute('data-at', String(i))
  }
  await page.getByText('Dogs', { exact: true }).click(); await expect(page.locator('.tests')).toContainText('dogs to choose from')
})

test('with reduced motion everything is shown at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/#/')
  for (const el of await page.locator('.rise').all()) await expect(el).toHaveCSS('opacity', '1')
})

test('no page is wider than the screen and errors stay out of the console', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  for (const r of ['', 'check', 'pets', 'join', 'how']) for (const [i, w] of [320, 360, 390, 412, 768, 1440].entries()) {
    await page.setViewportSize({ width: w, height: 800 }); if (!i) await page.goto('/#/' + r); await page.waitForTimeout(i ? 150 : 600) // opening the same address again would cancel the photo checker's download, and Safari reports that as an error
    expect((await page.locator('.bar').boundingBox())!.height, `menu at ${w} is at most two rows`).toBeLessThan(120)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${r || 'home'} at ${w}`).toBeLessThanOrEqual(0)
  }
  expect(errors).toEqual([])
})
