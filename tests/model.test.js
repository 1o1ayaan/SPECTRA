import test from 'node:test'
import assert from 'node:assert/strict'
import { seed } from '../src/services/seed.js'
import { derive, removeRecords, compare } from '../src/services/model.js'
import { inspect, normalize } from '../src/services/import.js'
test('seed reconciles every snapshot, file and relationship', () => {
  const { db, files } = seed(),
    w = derive(db)
  assert.deepEqual(
    [w.projects.length, w.assessments.length, w.assets.length, w.findings.length, w.reports.length],
    [8, 40, 300, 120, 60]
  )
  assert.equal(new Set(w.records.map((r) => r.id)).size, w.records.length)
  for (const a of w.assessments) {
    assert.equal(
      w.reports.filter((x) => x.assessment === a.id).reduce((s, x) => s + x.size, 0),
      a.size
    )
    assert.ok(w.projects.some((p) => p.id === a.project && p.at <= a.at))
    for (const f of a.findings) assert.ok(a.assets.some((x) => x.name === f.asset))
  }
  assert.equal(files.length, 60)
})
test('workflow changes leave saved data intact', () => {
  const { db } = seed(),
    a = db.assessments[0],
    before = structuredClone(a),
    f = a.findings[0]
  db.changes[f.id] = { status: 'Resolved' }
  assert.equal(derive(db).findings[0].status, 'Resolved')
  assert.deepEqual(a, before)
})
test('restore parent with children and purge only its own records', () => {
  const { db } = seed(),
    ids = [db.projects[0].id],
    d = removeRecords(db, ids, 'trash')
  assert.equal(derive(d).assessments.length, 35)
  assert.equal(derive(removeRecords(d, ids, 'restore')).assessments.length, 40)
  const purged = removeRecords(d, ids, 'purge')
  assert.equal(purged.assessments.length, 35)
  assert.ok(purged.reports.every((r) => r.project !== ids[0]))
})
test('comparison distinguishes missing findings from resolved ones', () => {
  const a = seed().db.assessments[0],
    b = structuredClone(a)
  b.findings[0].status = 'Resolved'
  b.findings.pop()
  b.findings[1].severity = 'Informational'
  const diff = compare(a, b)
  for (let label of ['Resolved', 'Severity changed', 'No longer recorded', 'Unchanged'])
    assert.ok(diff.some((d) => d.change === label))
  assert.ok(compare(b, a).some((d) => d.change === 'New'))
})
test('structured imports are local and original bytes survive', async () => {
  const inputs = [
    ['x.jsonl', '{"host":"a.example.org"}\n{"host":"b.example.org"}'],
    ['x.csv', 'title,asset,severity\nReview,a.example.org,High'],
    ['x.txt', '<script>hello</script>'],
  ]
  const files = await Promise.all(inputs.map(([name, text]) => inspect(new File([text], name))))
  const { assets, findings } = normalize(files)
  assert.equal(assets.length, 2)
  assert.equal(findings[0].severity, 'High')
  assert.equal(await files[2].file.text(), inputs[2][1])
  await assert.rejects(inspect(new File(['test'], 'bad.json')))
  await assert.rejects(inspect(new File(['test'], 'bad.png')))
  await assert.rejects(inspect(new File(['test'], 'bad.exe')))
})
