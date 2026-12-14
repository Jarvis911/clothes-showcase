import fs from 'node:fs'
let html = fs.readFileSync('dist/index.html', 'utf8')
const read = (p) => fs.readFileSync('dist/' + p, 'utf8')
html = html.replace(/<link rel="stylesheet" crossorigin href="([^"]+)">/, (_, path) => {
  const css = read(path).replace(
    /url\(([^)]+\.woff2?)\)/g,
    (_, p) =>
      'url(data:font/woff2;base64,' + fs.readFileSync('dist/assets/' + p).toString('base64') + ')',
  )
  return '<style>' + css + '</style>'
})
html = html.replace(
  /<script type="module" crossorigin src="([^"]+)"><\/script>/,
  (_, path) => '<script type="module">' + read(path).replace(/<\/script/gi, '<\\/script') + '</script>',
)
for (const file of [
  'opening',
  'camisole-skirt',
  'blouse-shorts',
  'blouse-skirt',
  'halter-shorts',
  'halter-skirt',
]) {
  const path = file + '.jpg'
  html = html.replaceAll(
    './' + path,
    'data:image/jpeg;base64,' + fs.readFileSync('dist/' + path).toString('base64'),
  )
}
fs.writeFileSync('../Atelier-Rosee.html', html)
