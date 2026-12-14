// Optional end-to-end check against a locally served production build.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const url = process.argv[2] || 'http://localhost:4173/'
const executablePath = process.env.CHROMIUM_PATH
async function run() {
  const browser = await chromium.launch({ executablePath, args: ['--enable-unsafe-swiftshader'] })
  try {
    const errors = []
    async function open(fallback = false) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      })
      page.setDefaultTimeout(90000)
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text().slice(0, 180))
      })
      if (fallback)
        await page.addInitScript(() => {
          const original = HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext = function (type, ...args) {
            return type === 'webgl2' ? null : original.call(this, type, ...args)
          }
          Object.defineProperty(window, 'localStorage', {
            get() {
              throw new Error('Storage unavailable')
            },
          })
        })
      await page.goto(url)
      await page.locator('.styleButton').waitFor()
      await page.locator('.load').waitFor({ state: 'detached' })
      return page
    }
    for (const fallback of [true, false]) {
      const page = await open(fallback)
      const tap = (s) => page.locator(s).first().tap()
      assert.equal(await page.locator('.catalogNotice').isVisible(), fallback)
      if (!fallback) {
        assert.equal(await page.locator('#opening').isVisible(), false)
        await tap('[title="Menu"]')
        const saver = page.getByRole('button', { name: /Battery saver/ })
        for (const active of ['true', 'false']) {
          await saver.tap()
          assert.equal(await saver.getAttribute('aria-pressed'), active)
        }
        await page.keyboard.press('Escape')
        for (const view of ['Full look', 'Back view', 'Close-up', 'Studio angle']) {
          await tap('[title="Camera views"]')
          await page.getByRole('button', { name: view, exact: true }).tap()
          assert.equal(await page.locator('.views').count(), 0)
        }
      }
      await tap('.styleButton')
      const choose = (name) => page.getByRole('button', { name, exact: true }).tap()
      assert.equal(
        await page.getByRole('button', { name: 'Lace cami', exact: true }).getAttribute('aria-pressed'),
        'true',
      )
      if (fallback) {
        const cuts = ['camisole', 'blouse', 'halter', 'tailored', 'organza', 'sash', 'ruche']
        const labels = [
          'Lace cami',
          'Dot blouse',
          'Lace halter',
          'Button set',
          'Sheer puff',
          'Dot sash',
          'Ruched',
        ]
        for (const [i, cut] of cuts.entries()) {
          await choose(labels[i])
          for (const [base, label] of [
            ['shorts', 'Shorts'],
            ['skirt', 'Pleated skirt'],
            ['mini', 'Denim mini'],
          ]) {
            await choose(label)
            const file = cut === 'camisole' && base === 'shorts' ? 'opening' : cut + '-' + base
            await page.waitForFunction(
              (file) => document.querySelector('#opening').src.endsWith('/' + file + '.jpg'),
              file,
            )
            await page.locator('#opening').evaluate((img) => img.decode())
          }
        }
      }
      await choose('Button set')
      await choose('Denim mini')
      await choose('Claret')
      await tap('text=Add look to bag')
      const pair = await page.locator('.drawer').innerText()
      for (const label of ['Button Top + Bag', 'Claret', 'Denim Mini', 'Stonewash', '$186'])
        assert.ok(pair.includes(label))
      await tap('text=Remove')
      await tap('text=Remove')
      await choose('Close')
      await tap('.styleButton')
      await choose('Dot blouse')
      await choose('Pleated skirt')
      if (fallback)
        await page.waitForFunction(
          () =>
            document.querySelector('#opening').src.endsWith('/blouse-skirt.jpg') &&
            document.querySelector('#opening').naturalWidth > 0,
        )
      await choose('Mocha')
      await choose('Powder Blue')
      await tap('text=Add look to bag')
      const basket = await page.locator('.drawer').innerText()
      for (const label of ['Dot Blouse', 'Powder Blue', 'Pleated Skirt', 'Mocha', '$158'])
        assert.ok(basket.includes(label))
      await tap('text=Remove')
      await tap('text=Remove')
      await choose('Close')
      await tap('.styleButton')
      await choose('Shorts')
      await choose('Lace halter')
      await tap('[title="Blush Pearl"]')
      await tap('[title="Vintage Indigo"]')
      await tap('text=Add look to bag')
      assert.match(await page.locator('.drawer').innerText(), /\$148/)
      await tap('.size')
      assert.equal(await page.locator('.size').first().getAttribute('aria-pressed'), 'true')
      await tap('text=Remove')
      assert.match(await page.locator('.drawer').innerText(), /Vintage Indigo/)
      await tap('text=Wrap at checkout')
      await page.getByText('All wrapped').waitFor()
      await tap('text=Continue exploring')
      assert.equal(await page.locator('.bag').getAttribute('aria-label'), 'Bag (0)')
      assert.equal(await page.locator('h1').textContent(), 'Rosewater')
      if (!fallback) {
        await tap('nav button:nth-child(2)')
        await tap('[title="Lighting"]')
        await page.locator('[aria-label="Sun angle"]').fill('64')
        await page.keyboard.press('Escape')
        assert.equal(await page.locator('nav [aria-pressed=true]').textContent(), 'Walk')
        await tap('nav button:first-child')
        await page.waitForTimeout(1800)
        await tap('nav button:last-child')
        await page.touchscreen.tap(160, 382)
        await page.locator('.macro').waitFor()
        await page.locator('[aria-label="Focus distance"]').fill('10')
        await page.setViewportSize({ width: 844, height: 390 })
        await page.getByText('1.0 cm').waitFor()
        await tap('text=Back')
        await tap('nav button:first-child')
        await tap('.styleButton')
        await page.waitForTimeout(600)
        assert.equal(
          await page.locator('.drawer').evaluate((el) => el.scrollWidth <= el.clientWidth),
          true,
        )
      }
      await page.close()
    }
    assert.deepEqual(errors, [])
    console.log('Passed browser checks for the touch UI, 3D views, fallback catalog and bag.')
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
