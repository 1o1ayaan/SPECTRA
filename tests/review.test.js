import test from 'node:test'
import assert from 'node:assert/strict'
import { normalize } from '../src/services/import.js'
import { reviewHost, reviewRecords } from '../src/services/review.js'
import { readFileSync } from 'node:fs'
const input = JSON.parse(readFileSync(new URL('../examples/endpoint-review.json', import.meta.url)))
const snapshot = { ...normalize([{ records: [input] }]), id: 'a', project: 'p', at: 1 }
test('host normalization uses only the hostname', () => {
  assert.equal(reviewHost('https://LIBRARY.example.org:444/catalog?query=3'), 'library.example.org')
  assert.equal(reviewHost('192.0.2.55'), '192.0.2.55')
  assert.equal(reviewHost('2001:db8::1'), '[2001:db8::1]')
  for (const v of [
    'bad address',
    'file:///x',
    'https://user:pass@example.org',
    'javascript:alert(1)',
    '999.200.0.1',
  ])
    assert.equal(reviewHost(v), '')
})
test('deduplicates records while preserving flag and project provenance', () => {
  const b = structuredClone(snapshot)
  b.id = 'b'
  b.project = 'other'
  b.assets[1].urls[1].jsSecretReported = false
  b.assets[1].urls[1].name += '?private=value#fragment'
  const result = reviewRecords([snapshot, b], 'library.example.org')
  assert.deepEqual(
    result.map((rs) => rs.length),
    [2, 3, 2, 2]
  )
  assert.deepEqual(result[2].find((r) => r.flag === 'JS secret reported').assessments, ['a'])
  assert.ok(!JSON.stringify(result).includes('private'))
  assert.equal(reviewRecords([snapshot, b], 'library.example.org', 'other')[2].length, 1)
  assert.equal(reviewRecords([snapshot], '192.0.2.55')[0].length, 1)
  assert.equal(reviewRecords([snapshot], 'brary.example.org')[0].length, 0)
})
