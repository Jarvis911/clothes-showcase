// Contact sheet for the outfit selector. Use the rendered 1440 x 910 studio views.
const { chromium } = require('playwright')
const { readFileSync } = require('node:fs')
const crops = [
  ['opening', 709, 496, 492],
  ['blouse-shorts', 694, 456, 533],
  ['halter-shorts', 707, 477, 515],
  ['tailored-skirt', 680, 463, 573],
  ['organza-mini', 686, 456, 577],
  ['sash-mini', 698, 472, 568],
  ['ruche-shorts', 688, 448, 543],
  ['opening', 744, 759, 400],
  ['tailored-skirt', 748, 738, 455],
  ['camisole-mini', 744, 751, 417],
]
async function render() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  try {
    const side = 208
    const page = await browser.newPage({ viewport: { width: side * crops.length, height: side } })
    const tiles = crops.map(([file, x, y, w]) => {
      const src = readFileSync('public/' + file + '.jpg').toString('base64')
      const s = side / w
      return `<div><img style="width:${1440 * s}px;left:${side / 2 - x * s}px;top:${side / 2 - y * s}px" src="data:image/jpeg;base64,${src}"></div>`
    })
    await page.setContent(
      `<style>body{display:flex;margin:0}div{position:relative;overflow:hidden;width:${side}px;height:${side}px}img{position:absolute}</style>` +
        tiles.join(''),
    )
    await page.evaluate(() => Promise.all([...document.images].map((im) => im.decode())))
    await page.screenshot({ path: 'public/wardrobe.jpg', type: 'jpeg', quality: 88 })
  } finally {
    await browser.close()
  }
}
render().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
