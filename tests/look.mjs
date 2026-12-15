import { chromium } from 'playwright'
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
p.on('pageerror', console.error)
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 300))
})
for (let route of process.argv.slice(2)) {
  await p.goto('http://127.0.0.1:5173/' + route)
  await p.waitForSelector('main h1', { timeout: 10000 }).catch(() => {})
  await p.waitForTimeout(600)
  await p.screenshot({ path: 'qa/' + route.replaceAll('/', '-') + '.png' })
  console.log(route, (await p.locator('body').innerText()).slice(-160))
}
await b.close()
