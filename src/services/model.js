export const levels = ['Critical', 'High', 'Medium', 'Low', 'Informational'],
  colors = ['#f43f5e', '#f97316', '#eab308', '#3b82f6', '#8994a3'],
  states = ['Open', 'Under Review', 'Confirmed', 'In Progress', 'Resolved', 'False Positive'],
  sources = ['Nuclei', 'Amass', 'SQLMap', 'FFUF', 'Dirsearch', 'Other'],
  day = 86400000
export const uid = (pre) => pre + '-' + crypto.randomUUID().slice(0, 8).toUpperCase()
export const date = (t) =>
  new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
export const time = (t) => new Date(t).toLocaleTimeString('en-GB')
export const size = (n) =>
  n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(2) + ' MB'
export const has = (s, q) => String(s).toLowerCase().includes(q.trim().toLowerCase())
export const blank = () => ({
  version: 1,
  projects: [],
  assessments: [],
  reports: [],
  logs: [],
  notes: [],
  marks: [],
  changes: {},
})
export const event = (category, r, action, at = Date.now()) => ({
  id: uid('LOG'),
  category,
  action,
  name: r.name,
  record: r.id,
  project: r.project || r.id,
  assessment: r.assessment || r.id,
  at,
})
export const dist = (rows) => levels.map((l) => rows.filter((r) => r.severity === l).length)
export const unique = (xs) => [...new Set(xs)]
export function derive(db) {
  const projects = db.projects.filter((p) => !p.deleted)
  const names = Object.fromEntries(db.projects.map((p) => [p.id, p.name]))
  const assessments = db.assessments
    .filter((a) => !a.deleted && projects.some((p) => p.id === a.project))
    .sort((a, b) => b.at - a.at)
  const ids = new Set(assessments.map((a) => a.id))
  const reports = db.reports.filter((r) => !r.deleted && ids.has(r.assessment))
  const rows = (key) =>
    assessments.flatMap((a) =>
      a[key].map((r) => ({ project: a.project, assessment: a.id, source: a.source, at: a.at, ...r }))
    )
  const assets = rows('assets'),
    findings = rows('findings').map((f) => ({ ...f, ...db.changes[f.id] }))
  const technologies = assets.flatMap((a) =>
    a.tech.map((t, i) => ({ ...a, ...t, asset: a.name, id: a.id + '-T' + i }))
  )
  const first = new Map()
  for (let t of technologies) first.set(t.project + '|' + t.name, t.at)
  for (let t of technologies) t.first = first.get(t.project + '|' + t.name)
  const endpoints = assets.flatMap((a) =>
    a.urls.map((u, i) => ({ ...a, ...u, asset: a.name, id: a.id + '-E' + i }))
  )
  const all = {
    projects,
    assessments,
    reports,
    assets,
    findings,
    technologies,
    endpoints,
    subdomains: assets.filter((a) => a.type === 'Subdomain'),
  }
  return {
    ...all,
    names,
    all,
    records: Object.entries(all)
      .slice(0, 5)
      .flatMap(([kind, rs]) => rs.map((r) => ({ ...r, kind }))),
  }
}
export function removeRecords(db, ids, mode) {
  let removed = new Set(ids)
  let d = { ...db }
  for (const key of ['projects', 'assessments', 'reports']) {
    d[key] = db[key].flatMap((r) => {
      if (
        mode === 'purge' &&
        (removed.has(r.id) || removed.has(r.project) || removed.has(r.assessment))
      ) {
        removed.add(r.id)
        for (const v of [...(r.assets || []), ...(r.findings || [])]) removed.add(v.id)
        return []
      }
      return [ids.includes(r.id) ? { ...r, deleted: mode === 'restore' ? null : Date.now() } : r]
    })
  }
  if (mode === 'purge') {
    d.notes = d.notes.filter((n) => !removed.has(n.parent))
    d.marks = d.marks.filter((id) => !removed.has(id))
    d.changes = Object.fromEntries(Object.entries(d.changes).filter(([id]) => !removed.has(id)))
  }
  return d
}
export function compare(a, b) {
  function diff(rows, other, key, kind) {
    function index(values) {
      const map = new Map(),
        counts = new Map()
      for (let value of values) {
        const label = key(value),
          n = 1 + (counts.get(label) || 0)
        counts.set(label, n)
        map.set(label + '\u0000' + n, value)
      }
      return map
    }
    const map = index(other),
      before = index(rows)
    return unique([...before.keys(), ...map.keys()]).map((name) => {
      const x = before.get(name),
        y = map.get(name)
      const change = !x
        ? 'New'
        : !y
          ? 'No longer recorded'
          : y.status === 'Resolved' && x.status !== 'Resolved'
            ? 'Resolved'
            : x.severity !== y.severity
              ? 'Severity changed'
              : x.status !== y.status ||
                  x.version !== y.version ||
                  x.type !== y.type ||
                  x.description !== y.description ||
                  x.fix !== y.fix ||
                  JSON.stringify(x.urls) !== JSON.stringify(y.urls)
                ? 'Updated'
                : 'Unchanged'
      return { id: kind + name, name: key(x || y), kind, x, y, change }
    })
  }
  return [
    ...diff(a.findings, b.findings, (r) => r.name + ' · ' + r.asset, 'Finding'),
    ...diff(a.assets, b.assets, (r) => r.name, 'Asset'),
    ...diff(
      a.assets.flatMap((x) => x.tech.map((t) => ({ ...t, asset: x.name }))),
      b.assets.flatMap((x) => x.tech.map((t) => ({ ...t, asset: x.name }))),
      (r) => r.name + ' · ' + r.asset,
      'Technology'
    ),
  ]
}
