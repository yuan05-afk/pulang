import { expect, test, type Page } from '@playwright/test'

// The two guides for people without a pet at hand. Both use the real pages and the real photo check.
const slow = { timeout: 40_000 }, guide = (p: Page) => p.locator('.guide'), title = (p: Page) => p.locator('.guide-title'), press = (p: Page, name: string) => guide(p).getByRole('button', { name }).click()

test('a newcomer follows the sample pet from its owner to its finder, only by pressing the guide', async ({ page }) => {
  await page.goto('/#/'); await page.getByRole('button', { name: 'Try it with a sample pet' }).click()
  await expect(title(page)).toHaveText('Pretend Halia is your cat'); await press(page, 'Use the photos')
  await expect(page.getByRole('button', { name: 'Remove photo 3' })).toBeVisible(slow); await expect(page.getByLabel('Name')).toHaveValue('Halia'); await press(page, 'Save pet')
  await expect(title(page)).toHaveText('Would a stranger’s photo find Halia?'); await expect(page.locator('.findme')).toContainText('Easy to find'); await expect(page.locator('.findme')).toBeInViewport({ ratio: .9 }); await press(page, 'Next: Halia gets out')
  await expect(title(page)).toHaveText('Oh no, Halia got out'); await page.reload(); await expect(title(page)).toHaveText('Oh no, Halia got out') // a reload keeps your place
  await press(page, 'Report missing'); await expect(page.getByRole('heading', { name: 'Halia is missing' })).toBeVisible(); await expect(page.getByText('Other people can’t see it')).toBeVisible()
  await press(page, 'Check this photo'); await expect(page.locator('.versus-info h2')).toHaveText('Halia', slow); await expect(page.locator('.versus-info .closeness')).toHaveText('Very close match')
  await press(page, 'Tell Halia’s owner'); await expect(page.getByRole('heading', { level: 1 })).toContainText('Halia’s owner has been told')
  await press(page, 'See membership'); await expect(page.getByText('Simulated payment')).toBeVisible(); await expect(guide(page)).toContainText('Step 7 of 7')
  await press(page, 'Finish'); await expect(guide(page)).toHaveCount(0); await page.goto('/#/pets'); await expect(page.getByRole('heading', { name: 'Halia' })).toHaveCount(0)
})

test('the page’s own buttons work in the guide too, and it can be closed at any time', async ({ page }) => {
  await page.goto('/#/pets'); await page.getByRole('button', { name: 'Use Halia, our sample cat' }).click(); await expect(title(page)).toHaveText('Pretend Halia is your cat')
  await expect(page.locator('form .btn[data-aim]')).toBeEnabled(slow); await page.locator('form').getByRole('button', { name: 'Save pet' }).click()
  await page.locator('.mine').getByRole('button', { name: 'Report missing' }).click(); await expect(title(page)).toHaveText('Now you are a stranger')
  await page.goto('/#/how'); await expect(guide(page).getByRole('button', { name: 'Check this photo' })).toBeVisible()
  await guide(page).getByRole('button', { name: 'Close the guide' }).click(); await expect(guide(page)).toHaveCount(0); await page.reload(); await expect(page.locator('h1')).toBeVisible(); await expect(guide(page)).toHaveCount(0)
})

test('the sample photos on Check a photo show when the check is right and when it is wrong', async ({ page }) => {
  await page.goto('/#/check'); await page.getByRole('button', { name: 'No photo? Use ours' }).click()
  await expect(title(page)).toHaveText('Right. This is Mimi.', slow); await expect(page.locator('.versus-info h2')).toHaveText('Mimi'); await expect(page.locator('figcaption').first()).toHaveText('Sample photo')
  await press(page, 'Next: an unknown pet'); await expect(title(page)).toHaveText('Right. There is no match.', slow)
  await press(page, 'Next: a hard photo'); await expect(title(page)).toHaveText('Wrong. This is Putih.', slow)
  await page.getByRole('button', { name: 'Use another photo' }).first().click(); await expect(guide(page)).toHaveCount(0)
  await expect(page.locator('.trials').getByText('It was right')).toHaveCount(2); await expect(page.locator('.trials').getByText('It was wrong')).toHaveCount(1)
})

test('your own photo is never marked right or wrong', async ({ page }) => {
  await page.goto('/#/check'); await page.setInputFiles('#photo', 'public/demo/tour-d768c4324-2.jpg'); await expect(page.locator('.results h1')).toBeVisible(slow)
  await expect(guide(page)).toHaveCount(0); await expect(page.locator('figcaption').first()).toHaveText('Your photo')
})

test('a sample pet stays in the browser, even for someone who is signed in', async ({ page }) => {
  const sent: string[] = []
  await page.route('**/api/session', r => r.fulfill({ json: { email: 'someone@example.com' } }))
  await page.route('**/api/pets*', r => { if (r.request().method() !== 'GET') sent.push(r.request().method()); return r.fulfill({ json: { pets: [], id: 'x' } }) })
  await page.goto('/#/pets?try'); await expect(page.getByText('Signed in as')).toBeVisible(); await press(page, 'Use the photos'); await guide(page).getByRole('button', { name: 'Save pet' }).click(slow)
  await press(page, 'Next: Halia gets out'); await press(page, 'Report missing'); await expect(page.getByRole('heading', { name: 'Halia is missing' })).toBeVisible()
  await page.locator('.mine').getByRole('button', { name: 'Remove' }).click(); await expect(title(page)).toHaveText('Pretend Halia is your cat'); expect(sent).toEqual([])
})

test('the guide fits the screen and leaves the main button of each page reachable', async ({ page }) => {
  for (const w of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width: w, height: 800 }); await page.goto('/#/'); await page.goto('/#/pets?try'); await expect(guide(page)).toBeVisible(); await page.waitForTimeout(800)
    const b = (await guide(page).boundingBox())!; expect(b.x, `left at ${w}`).toBeGreaterThanOrEqual(0); expect(b.x + b.width, `right at ${w}`).toBeLessThanOrEqual(w); expect(b.height, `height at ${w}`).toBeLessThan(260)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
    await page.evaluate(() => scrollTo(0, 1e6)); const foot = await page.locator('.foot').evaluate(e => e.getBoundingClientRect().bottom); expect(foot, `the page end is above the guide at ${w}`).toBeLessThanOrEqual((await guide(page).boundingBox())!.y + 62)
  }
})

test('nothing is wider than a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const h of ['', 'check', 'pets', 'join', 'how']) { await page.goto('/#/' + h); await expect(page.locator('h1').first()).toBeVisible(); await page.waitForTimeout(400); expect(await page.evaluate(() => document.documentElement.scrollWidth), `#/${h}`).toBeLessThanOrEqual(320) }
  await page.goto('/#/check'); await page.getByRole('button', { name: 'No photo? Use ours' }).click(); await expect(page.locator('.others li').first()).toBeVisible(slow); await page.waitForTimeout(400)
  expect(await page.evaluate(() => Math.max(...[...document.querySelectorAll('.results *')].map(e => e.getBoundingClientRect().right)))).toBeLessThanOrEqual(320)
})

const breakWorker = (page: Page) => page.addInitScript(() => { const post = Worker.prototype.postMessage; let broken = true; addEventListener('mend', () => { broken = false }); Worker.prototype.postMessage = function (this: Worker, m: { id: number }, ...a: []) { if (broken) setTimeout(() => this.dispatchEvent(new MessageEvent('message', { data: { id: m.id, error: 'Could not load the model' } }))); else post.call(this, m, ...a) } as typeof post })

test('when the photo check cannot load, the guide says why and can try again', async ({ page }) => {
  await breakWorker(page)
  await page.goto('/#/pets?try'); await press(page, 'Use the photos'); await expect(guide(page)).toContainText('did not finish loading', slow)
  await page.evaluate(() => dispatchEvent(new Event('mend'))); await press(page, 'Try again'); await expect(guide(page).getByRole('button', { name: 'Save pet' })).toBeVisible(slow)
})

test('a check that fails at once goes back to the start and says why', async ({ page }) => {
  await breakWorker(page); await page.goto('/#/check'); await page.setInputFiles('#photo', 'public/demo/tour-d768c4324-2.jpg')
  await expect(page.getByRole('alert')).toContainText('did not finish loading'); await expect(page.locator('h1')).toHaveText('Check a photo')
})
