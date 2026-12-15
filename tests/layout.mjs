import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
import { pages } from '../src/nav.js'
const base = process.env.BASE || 'http://127.0.0.1:5173'
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({ deviceScaleFactor: 1 })
const problems = []
p.on('pageerror', (e) => problems.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') problems.push(m.text().slice(0, 250))
})
const routes = [...pages.map(([key]) => key), 'projects/PRJ-001', 'assessments/ASM-1040']
const sizes = [
  [1440, 900],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1280, 720],
  [1366, 768],
  [1536, 864],
  [1920, 1080],
]
const shots = []
for (const route of routes) {
  await p.setViewportSize({ width: 1440, height: 900 })
  await p.goto(base + '/' + route)
  await p.waitForSelector('main h1', { timeout: 10000 })
  await p.waitForTimeout(550)
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(90)
    let err = await p.evaluate(() => {
      const main = document.querySelector('main')
      return [
        document.documentElement,
        main,
        document.querySelector('header'),
        ...main.querySelectorAll('.panel,.head,.filters,.bar,.stats button,.distribution,.row'),
      ]
        .filter(
          (x) =>
            x.scrollWidth > x.clientWidth + 2 &&
            !x.closest('table,.steps,.graphnode,.board,.tabs,.tablebox')
        )
        .map((x) => [x.className, x.scrollWidth - x.clientWidth])
        .slice(0, 7)
    })
    if (err.length) problems.push([route, width, err])
    if (width === 1440 || width === 390 || ['overview', 'assessments'].includes(route)) {
      const name = route.replace('/', '-') + '-' + width + '.png'
      await p.screenshot({ path: 'qa/' + name })
      if (width === 1440) shots.push(name)
    }
  }
  console.log('checked', route)
}
await p.setViewportSize({ width: 1440, height: 900 })
await p.goto(base + '/overview')
await p.waitForSelector('main h1')
await p.keyboard.press('Control+d')
await p.waitForTimeout(800)
await p.screenshot({ path: 'qa/light.png' })
for (let i = 0; i < shots.length; i += 6) {
  await writeFile(
    'qa/sheet.html',
    '<body style="margin:0;background:#444;display:grid;grid-template-columns:repeat(2,1fr);gap:5px">' +
      shots
        .slice(i, i + 6)
        .map((s) => '<img src="' + s + '" width="680">')
        .join('')
  )
  await p.goto(new URL('../qa/sheet.html', import.meta.url).href)
  await p.setViewportSize({ width: 1365, height: 1285 })
  await p.screenshot({ path: 'qa/sheet' + i + '.png' })
}
await writeFile('qa/layout.json', JSON.stringify(problems, null, 2))
console.log('problems', JSON.stringify(problems).slice(0, 1200))
await b.close()
if (problems.length) process.exitCode = 1
