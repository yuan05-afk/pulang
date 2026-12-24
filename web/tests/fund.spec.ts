import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

// Why owners pay, and how finders and sponsors help: the find-me check, keeping watch, found photos, posters and gifts.
const slow = { timeout: 40_000 }, demo = (f: string) => `public/demo/${f}`, tour = (n: number) => demo(`tour-d768c4324-${n}.jpg`), note = (p: Page) => p.locator('.toast')
const join = async (page: Page) => { await page.goto('/#/join'); await page.getByRole('button', { name: 'Start membership' }).click(); await expect(page.getByText('No money moved')).toBeVisible() }
async function addCat(page: Page, photos: string[], name = 'Ginger') {
  await page.goto('/#/pets'); await page.setInputFiles('input[type=file] >> nth=0', photos); await expect(page.getByRole('button', { name: `Remove photo ${photos.length}` })).toBeVisible(slow)
  await page.getByLabel('Name').fill(name); await page.getByRole('button', { name: 'Save pet' }).click(); await expect(page.getByRole('heading', { name })).toBeVisible()
}
async function leave(page: Page, photo: string, area = '') {
  await page.goto('about:blank'); await page.goto('/#/check'); await page.setInputFiles('#photo', photo); await expect(page.locator('.results h1')).toBeVisible(slow)
  const none = page.getByText('None of these is the pet'); if (await none.count()) await none.click()
  await page.getByLabel('Where did you see it?').fill(area); await page.getByRole('button', { name: 'Leave the photo' }).click(); await expect(page.locator('.leave[data-done]')).toBeVisible()
}

test('the first screen says who pays and why', async ({ page }) => {
  await page.goto('/#/'); await expect(page.locator('.hero .lead')).toBeInViewport(); await expect(page.locator('.hero .lead')).toContainText('RM10 a month'); await expect(page.locator('.pile > .panel h2').first()).toContainText('Owners join')
})

test('the find-me check gives the levels its test was scored with', async ({ page }) => {
  await page.goto('/#/join'); const box = page.locator('.perk .findme'), facts = JSON.parse(readFileSync(demo('find-me.json'), 'utf8')), said = (kind: string, level: string) => `${Math.round(facts[kind].levels[level].first_five.rate * 100)} of 100 ${kind}s`
  await expect(box).toContainText('Hard to find'); await expect(box).toContainText(said('cat', 'hard')); await expect(box).toContainText('Photo 2 is the weakest')
  await page.locator('.perk').getByText('Rimau').click(); await expect(box).toContainText('Could be easier to find'); await expect(box).toContainText(said('cat', 'fair'))
  await page.locator('.perk').getByText('Hitam').click(); await expect(box).toContainText('Easy to find'); await expect(box).toContainText(said('dog', 'easy')); await expect(box).not.toContainText('weakest')
})

test('members get the find-me check, and better photos change the result', async ({ page }) => {
  await addCat(page, [tour(1)]); await expect(page.locator('.findme')).toHaveCount(0); await expect(page.locator('.teaser')).toContainText('Members get')
  await join(page); await page.getByRole('link', { name: 'Go to My pets' }).click(); await expect(page.locator('.findme')).toContainText('One photo is not enough')
  await page.getByRole('button', { name: 'Change photos' }).click(); await page.setInputFiles('input[type=file] >> nth=0', [tour(3), tour(4)]); await expect(page.getByRole('button', { name: 'Remove photo 3' })).toBeVisible(slow)
  await page.getByRole('button', { name: 'Save changes' }).click(); await expect(note(page)).toContainText('Ginger is updated'); await expect(page.locator('.findme')).toContainText('Easy to find'); await expect(page.locator('.mine > li')).toHaveCount(1)
})

test('a photo left before the pet is reported is found by its owner later, free', async ({ page }) => {
  await leave(page, tour(2), 'Damansara'); await expect(page.locator('.counted')).toContainText('RM1 for rescue animals')
  await leave(page, demo('sample-14e788800-1.jpg')) // a dog nobody is missing
  await addCat(page, [tour(1), tour(3)]); await page.getByRole('button', { name: 'Report missing' }).click(); await page.getByRole('button', { name: 'Look through found photos' }).click()
  await expect(page.locator('.sightings li')).toHaveCount(1); await expect(page.locator('.sightings li')).toContainText('Damansara')
  await page.getByRole('button', { name: 'Not Ginger' }).click(); await expect(page.locator('.sightings li')).toHaveCount(0); await expect(page.locator('.sightings')).toContainText('2 found photos were compared')
  await page.reload(); await page.getByRole('button', { name: 'Look through found photos' }).click(); await expect(page.locator('.sightings')).toContainText('None looks like Ginger yet')
})

test('for members the search runs by itself', async ({ page }) => {
  await join(page); await addCat(page, [tour(1), tour(3)]); await page.getByRole('button', { name: 'Report missing' }).click(); await expect(page.locator('.sightings')).toContainText('We are keeping watch'); await expect(page.locator('.sightings')).toContainText('0 found photos were compared')
  await leave(page, tour(2), 'Damansara'); await page.goto('about:blank'); await page.goto('/#/how')
  await expect(note(page)).toContainText('Someone may have found Ginger'); await note(page).getByRole('link', { name: 'See the photo' }).click(); await expect(page.locator('.sightings li')).toHaveCount(1)
})

test('a sponsor does not pay for repeats or for too many photos, and a photo can be taken back', async ({ page }) => {
  const paid = page.locator('.counted')
  await leave(page, tour(2)); await expect(paid).toContainText('RM1'); await leave(page, tour(2)); await expect(paid).toContainText('Sponsors don’t pay for repeats')
  await leave(page, demo('sample-14e788800-1.jpg')); await expect(paid).toContainText('RM1'); await leave(page, tour(1)); await expect(paid).toContainText('RM1'); await leave(page, demo('sample-89f229ee8-3.jpg')); await expect(paid).toContainText('Sponsors pay for 3 photos a day')
  await page.getByRole('button', { name: 'Take the photo back' }).click(); await expect(page.getByRole('button', { name: 'Leave the photo' })).toBeVisible()
  expect(await page.evaluate(() => JSON.parse(Object.entries(localStorage).find(([k]) => k.startsWith('pulang-2'))![1]).found.length)).toBe(3)
})

test('an owner makes a poster, and a reunion ends with a simulated gift', async ({ page }) => {
  await addCat(page, [tour(1)]); await page.getByRole('button', { name: 'Report missing' }).click(); await page.getByRole('button', { name: 'Make a poster' }).click(); await page.getByLabel('Phone number').fill('012-345 6789'); await page.waitForTimeout(600)
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save poster' }).click()]); expect(file.suggestedFilename()).toBe('missing-ginger.png'); expect(readFileSync((await file.path())!).length).toBeGreaterThan(100_000)
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('6789') // the phone number is not kept
  await page.getByRole('button', { name: 'Ginger is home' }).click(); await expect(page.locator('.gift')).toBeInViewport(); await page.locator('.gift').getByText('RM50').click(); await page.getByRole('button', { name: 'Give RM50' }).click()
  await expect(page.locator('.gift')).toContainText('RM49.00 is left'); await expect(page.locator('.gift')).toContainText('no money moved')
})
