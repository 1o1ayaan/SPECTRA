import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
const base = process.env.BASE || 'http://127.0.0.1:5173'
const browser = await chromium.launch({ channel: 'chrome' })
const p = await browser.newPage({ viewport: { width: 1366, height: 768 } })
p.setDefaultTimeout(10000)
const errors = [],
  external = []
p.on('pageerror', (e) => errors.push(e.message))
await p.route('**/*', (r) => {
  const url = new URL(r.request().url())
  if (['http:', 'https:'].includes(url.protocol) && url.origin !== base) {
    external.push(url.origin)
    return r.abort()
  }
  return r.continue()
})
await mkdir('qa', { recursive: true })
const button = (name) => p.getByRole('button', { name, exact: true }).first().click()
const see = (text) => p.getByText(text, { exact: true }).first().waitFor()
async function review(value) {
  await p.getByRole('searchbox', { name: 'URL or IP address' }).fill(value)
  await button('Review records')
}
try {
  await p.goto(base + '/review')
  await review('bad url')
  await p.getByRole('alert').waitFor()
  await review('192.0.2.1')
  await see('Exact match')
  await review('no-records.example.org')
  await p.getByText('No records for this host in the selected projects.').waitFor()
  await button('Clear review')
  const [d] = await Promise.all([p.waitForEvent('download'), p.getByText('Sample report').click()])
  await d.saveAs('qa/sample-review.json')
  await button('Import report')
  await p.locator('input[type=file]').setInputFiles(path.resolve('qa/sample-review.json'))
  await button('Continue')
  await p.locator('.cm-editor').waitFor()
  await button('Continue')
  await p.getByLabel('Associated project').selectOption('PRJ-001')
  for (let i = 0; i < 3; i++) await button('Continue')
  await button('Save assessment')
  await p.waitForURL('**/assessments/ASM-*')
  await p.goto(base + '/review')
  await review('https://LIBRARY.example.org/catalog?ignored=yes')
  await see('archive.library.example.org')
  await p.locator('.reviewsteps button').nth(1).click()
  await see('https://archive.library.example.org/summary')
  await p.locator('.reviewsteps button').nth(2).click()
  await see('JS secret reported')
  await see('Undocumented')
  for (const [width, height] of [
    [1366, 768],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1280, 720],
    [1440, 900],
    [1536, 864],
    [1920, 1080],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(100)
    assert.equal(await p.locator('main').evaluate((el) => el.scrollWidth > el.clientWidth + 1), false)
    if (width === 1366 || width === 390) await p.screenshot({ path: 'qa/review-' + width + '.png' })
  }
  await button('View sources')
  await see('Source assessments')
  await p.getByRole('dialog').locator('button.line').click()
  await p.waitForURL('**/assessments/*?tab=Endpoints')
  assert.deepEqual(errors, [])
  assert.deepEqual(external, [])
  console.log(
    'Review passed: address validation, IP, sample import, flags, source links, eight sizes, zero external HTTP requests'
  )
} finally {
  await browser.close()
}

