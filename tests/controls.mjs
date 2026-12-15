import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
const p = await browser.newPage({ viewport: { width: 1536, height: 864 }, acceptDownloads: true })
p.setDefaultTimeout(8000)
const base = process.env.BASE || 'http://127.0.0.1:5173'
const errors = []
p.on('pageerror', (e) => {
  console.log(e.message)
  errors.push(e.message)
})
p.on('console', (m) => {
  if (m.type() === 'error') {
    console.log(m.text().slice(0, 200))
    errors.push(m.text().slice(0, 100))
  }
})
const go = async (route) => {
  await p.goto(base + '/' + route)
  await p.locator('main h1').first().waitFor()
}
const click = (name) => p.getByRole('button', { name, exact: true }).first().click()
const menu = (name) => p.getByRole('menuitem', { name, exact: true }).first().click()
const see = (text) => p.getByText(text, { exact: true }).first().waitFor()
try {
  await go('projects')
  await click('List')
  await click('Actions')
  await menu('Edit or rename')
  await p.getByLabel('Project name').fill('Demo A')
  await click('Save changes')
  await see('Demo A')
  await click('Actions')
  await menu('Duplicate project details')
  await see('Demo A (copy)')
  await click('Actions')
  await menu('Archive')
  await p.getByLabel('Project status').selectOption('Archived')
  await see('Demo A (copy)')
  await click('Actions')
  await menu('Restore')
  await p.getByLabel('Project status').selectOption('Active')
  await see('Demo A (copy)')
  console.log('Project actions')
  await go('projects/PRJ-001')
  for (const t of [
    'Assessments',
    'Assets',
    'Findings',
    'Reports',
    'Notes',
    'Activity',
    'Settings',
    'Overview',
  ]) {
    await click(t)
    await p.waitForTimeout(300)
    assert.equal(await p.getByText('Reload', { exact: true }).count(), 0)
  }
  await go('reports')
  await click('Grid')
  await click('Actions')
  await menu('Rename or organize')
  await p.getByLabel('folder', { exact: true }).fill('Special')
  await click('Save changes')
  await p.getByLabel('folders', { exact: true }).selectOption('Special')
  await click('Actions')
  await menu('Archive')
  await p.getByLabel('Collection').selectOption('Archived')
  await click('Actions')
  await menu('Restore')
  console.log('Tabs and report organization')
  await go('assessments/ASM-1040')
  await click('Evidence')
  await p.getByText('atlas-control-register.png').first().click()
  await p.locator('.filepreview img').waitFor()
  await p.screenshot({ path: 'qa/evidence.png' })
  await click('Close')
  await click('Notes')
  await click('Edit note')
  await p.locator('textarea').fill('New note **bold**')
  await click('Done')
  await see('bold')
  await click('Delete note')
  await see('No notes yet')
  await click('Compare')
  await p.locator('.changeSummary button').nth(3).click()
  await p.locator('details summary').first().click()
  await p.locator('.diffTable').first().waitFor()
  const [d] = await Promise.all([
    p.waitForEvent('download'),
    (async () => {
      await click('Export comparison')
      await menu('Export PDF')
    })(),
  ])
  await d.saveAs('qa/comparison.pdf')
  console.log('Evidence, notes and comparison')
  await go('assessments')
  await click('Next page')
  await p.getByText('ASM-1028').first().waitFor()
  await click('Previous page')
  await p.getByText('ASM-1040').first().waitFor()
  await click('Actions')
  await menu('Rename')
  await p.getByRole('dialog').locator('input').fill('Renamed snapshot')
  await click('Save changes')
  await see('Renamed snapshot')
  await p.locator('tbody input').first().check()
  await click('Move to trash')
  await p.waitForTimeout(400)
  await go('trash')
  await click('Delete permanently')
  await p.getByRole('dialog').getByText('Delete permanently').click()
  await see('No matching records')
  await go('assessments')
  await see('39 records')
  console.log('History paging, rename, permanent deletion')
  await go('settings?tab=Appearance')
  await p.getByLabel('Font size').selectOption('16')
  await p.getByLabel('Interface density').selectOption('Compact')
  await p.getByLabel('Reduce motion').check()
  await p.setViewportSize({ width: 390, height: 844 })
  await click('Navigation')
  await p.locator('nav a[href="/assessments"]').click()
  await p.getByRole('heading', { name: 'Assessment History' }).waitFor()
  await click('Notifications')
  await click('Close')
  await click('Quick actions')
  await menu('New project')
  await click('Cancel')
  console.log('Preferences and mobile navigation')
  assert.deepEqual(errors, [])
} finally {
  await p.screenshot({ path: 'qa/controls.png' })
  await browser.close()
}
