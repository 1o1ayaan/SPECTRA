import { reportLabels } from './review.js'
import Papa from 'papaparse'
import { uid, states, levels } from './model.js'
const extensions = ['JSON', 'JSONL', 'CSV', 'TXT', 'PNG', 'JPG', 'JPEG', 'PDF']
export async function inspect(file) {
  const type = file.name.split('.').pop().toUpperCase()
  if (!extensions.includes(type) || !file.size) throw Error('Unsupported or empty file')
  const bytes = new Uint8Array(await file.arrayBuffer())
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (x) =>
    x.toString(16).padStart(2, '0')
  ).join('')
  const signature = {
    PNG: [137, 80, 78, 71, 13, 10, 26, 10],
    JPG: [255, 216],
    JPEG: [255, 216],
    PDF: [37, 80, 68, 70, 45],
  }[type]
  let records = []
  if (signature) {
    if (!signature.every((v, i) => v === bytes[i]))
      throw Error('File signature does not match extension')
  } else {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^\uFEFF/, '')
    if (type === 'JSON') records = [JSON.parse(text)].flat()
    if (type === 'JSONL')
      records = text
        .split(/\r?\n/)
        .filter((x) => x.trim())
        .map((x) => JSON.parse(x))
    if (type === 'CSV') {
      let result = Papa.parse(text, { header: true, skipEmptyLines: true })
      if (result.errors.some((e) => e.type !== 'Delimiter')) throw Error(result.errors[0].message)
      records = result.data
    }
  }
  return { file, type, hash, records, id: uid('RPT'), name: file.name, size: file.size }
}
const str = (x, fallback = '') => (typeof x === 'string' || typeof x === 'number' ? String(x) : fallback)
export function normalize(files) {
  const map = new Map(),
    findings = []
  function asset(x) {
    if (!x) return
    const name = str(x) || str(x.name || x.asset || x.host || x.domain || x.url)
    if (!name) return
    let a = map.get(name)
    if (!a) {
      a = { id: uid('AST'), name, type: str(x.type || x.category, 'Other'), tech: [], urls: [] }
      map.set(name, a)
    }
    for (let t of [x.tech || x.technology || x.technologies || []].flat().filter(Boolean)) {
      const label = str(t) || str(t.name)
      if (label && !a.tech.some((r) => r.name === label))
        a.tech.push({
          name: label,
          category: str(t.category, 'Other'),
          version: str(t.version, 'Unknown'),
        })
    }
    for (let u of [x.urls || x.endpoints || (x.url ? x : [])].flat().filter(Boolean)) {
      const label = str(u) || str(u.name || u.url)
      if (label)
        a.urls.push({
          name: label,
          method: str(u.method, 'Unknown'),
          status: str(u.status, 'Unknown'),
          content: str(u.content || u.contentType),
          notes: str(u.notes),
          ...reportLabels(u),
        })
    }
    return name
  }
  function finding(f) {
    if (!f) return
    const name = str(f) || str(f.title || f.name || f.finding || f.info?.name)
    if (!name) return
    const host = str(f.asset || f.host || f.domain || f.url)
    if (host && !map.has(host)) asset(host)
    findings.push({
      id: uid('FND'),
      name,
      asset: host || 'Unassigned',
      severity:
        levels.find((x) => x.toLowerCase() === str(f.severity || f.info?.severity).toLowerCase()) ||
        'Informational',
      status: states.includes(f.status) ? f.status : 'Open',
      description: str(f.description || f.info?.description),
      evidence: str(f.evidence, 'See original report'),
      fix: str(f.fix || f.remediation),
      reference: str(f.reference),
    })
  }
  for (const { records } of files)
    for (const r of records) {
      if (!r || typeof r !== 'object') continue
      if (Array.isArray(r.assets)) r.assets.forEach(asset)
      if (Array.isArray(r.findings)) r.findings.forEach(finding)
      if (r.severity || r.finding || r.info?.severity || r.title) finding(r)
      else if (r.host || r.domain || r.asset || r.url || (r.name && r.type)) asset(r)
    }
  return { assets: [...map.values()], findings }
}
