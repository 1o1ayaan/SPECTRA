import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
const base = process.env.BASE || 'http://127.0.0.1:5173'
const user = path.resolve('.cache/qa-' + Date.now())
await mkdir('qa', { recursive: true })
let context, p
const errors = []
const launch = async () => {
  context = await chromium.launchPersistentContext(user, {
    channel: 'chrome',
    headless: true,
    viewport: { width: 1366, height: 768 },
    acceptDownloads: true,
  })
  p = context.pages()[0]
  p.setDefaultTimeout(11000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 500))
      errors.push(m.text().slice(0, 100))
    }
  })
}
const btn = (name) => p.getByRole('button', { name, exact: true }).first()
const click = (name) => btn(name).click()
const see = async (text) => p.getByText(text, { exact: true }).first().waitFor()
const menu = (name) => p.getByRole('menuitem', { name, exact: true }).click()
const go = async (url) => {
  await p.goto(base + url)
  await p.locator('main h1').first().waitFor()
}
const snap = (name) => p.screenshot({ path: 'qa/' + name + '.png' })
const getFile = async (action, file) => {
  let d = p.waitForEvent('download')
  await action()
  const item = await d
  await item.saveAs('qa/' + file)
  return readFile('qa/' + file)
}
const json = {
  assets: [
    {
      name: 'archive.example.org',
      type: 'Domain',
      tech: [{ name: 'Atlas.js', version: '3' }],
      urls: [{ name: 'https://archive.example.org/example', method: 'GET', status: 200 }],
    },
  ],
  findings: [
    {
      title: 'Archive inventory review',
      severity: 'High',
      asset: 'archive.example.org',
      evidence: 'fixture-9826',
    },
  ],
  inert: '<script>throw Error("not inert")</script>',
}
const content = Buffer.from(JSON.stringify(json, null, 2))
await launch()
try {
  await go('/projects')
  await click('New project')
  await p.getByLabel('Project name').fill('QA Project')
  await click('Create project')
  await see('QA Project')
  console.log('Created project')
  await p.getByText('QA Project', { exact: true }).first().click()
  await click('Import report')
  await p.locator('input[type=file]').setInputFiles([
    { name: 'archive.json', mimeType: 'application/json', buffer: content },
    { name: 'memo.txt', mimeType: 'text/plain', buffer: Buffer.from('Second saved original') },
  ])
  await click('Continue')
  await p.locator('.cm-editor').waitFor()
  await click('Continue')
  await click('Continue')
  await p.getByLabel('Assessment name').fill('QA Snapshot')
  await click('Continue')
  await click('Continue')
  await click('Save assessment')
  await p.waitForURL('**/assessments/ASM-*')
  await see('QA Snapshot')
  const saved = p.url()
  console.log('Saved', saved)
  await p.reload()
  await see('QA Snapshot')
  for (let tab of [
    'Assets',
    'Subdomains',
    'Technologies',
    'Endpoints',
    'Findings',
    'Evidence',
    'Source Reports',
    'Raw Data',
    'Notes',
    'Timeline',
    'Summary',
  ]) {
    await click(tab)
    await p.waitForTimeout(350)
    if (tab === 'Source Reports') {
      await p.getByText('archive.json', { exact: true }).first().click()
      await p.getByRole('dialog').locator('.cm-editor').waitFor()
      const bytes = await getFile(
        () => p.getByRole('dialog').getByLabel('Download original').click(),
        'original.json'
      )
      assert.deepEqual(bytes, content)
      await click('Close')
    }
    if (tab === 'Raw Data') {
      await p.getByPlaceholder('Find in file…').fill('fixture-9826')
      await click('Next match')
      await p.locator('.cm-searchMatch, .cm-selectionBackground').first().waitFor({ state: 'attached' })
      await click('Fullscreen')
      await snap('raw')
      await click('Exit fullscreen')
    }
    if (tab === 'Notes') {
      await click('Add note')
      await p.locator('textarea').fill('**Persistent note**')
      await p.waitForTimeout(880)
      await click('Done')
      await see('Persistent note')
    }
    console.log('Checked', tab)
  }
  await click('Add bookmark')
  await btn('Remove bookmark').waitFor()
  await click('Compare')
  await see('Report Comparison')
  await click('Swap')
  await p.goto(saved)
  await see('QA Snapshot')
  const pdf = await getFile(async () => {
    await click('Export')
    await menu('PDF report')
  }, 'report.pdf')
  assert.equal(pdf.slice(0, 4).toString(), '%PDF')
  console.log('Compared and exported')
  await context.close()
  await launch()
  await go('/bookmarks')
  await p.getByText('QA Snapshot', { exact: true }).first().click()
  await click('Notes')
  await see('Persistent note')
  await click('Raw Data')
  await p.locator('.cm-editor').waitFor()
  console.log('Reopened after browser restart')
  await go('/settings?tab=Data+management')
  let backup = JSON.parse(await getFile(() => click('Export workspace'), 'backup.json'))
  assert.equal(backup.db.assessments.length, 41)
  await click('Clear local data')
  await click('Confirm replacement')
  await p.waitForURL('**/overview')
  await p.waitForTimeout(700)
  await go('/settings?tab=Data+management')
  await p.locator('input[type=file]').setInputFiles(path.resolve('qa/backup.json'))
  await click('Confirm replacement')
  await p.waitForURL('**/overview')
  await p.waitForTimeout(800)
  await go('/bookmarks')
  await see('QA Snapshot')
  console.log('Backup restored')
  await go('/assessments')
  await p.getByPlaceholder('Search by name or ID…').fill('QA Snapshot')
  await see('1 records')
  await click('Quick preview')
  await click('Open assessment')
  await click('Assessment History')
  assert.equal(await p.getByPlaceholder('Search by name or ID…').inputValue(), 'QA Snapshot')
  await p.locator('tbody').getByLabel('Actions').first().click()
  await menu('Move to trash')
  await see('No matching records')
  await go('/trash')
  await click('Restore')
  await see('No matching records')
  await go('/assessments')
  await see('QA Snapshot')
  console.log('Filters, preview and restore passed')
  await p.keyboard.press('Control+k')
  await p.getByPlaceholder('Search pages, records or notes…').fill('QA Snapshot')
  await p.keyboard.press('Enter')
  await p.waitForURL(saved)
  assert.deepEqual(errors, [])
  console.log('PASS')
} catch (e) {
  console.log((await p.locator('body').innerText()).slice(-900))
  await snap('failed')
  throw e
} finally {
  await context.close()
}
