// All inputs are already stored observations. URL is used only for parsing.
function parsed(value) {
  const input = String(value ?? '').trim()
  if (!input || /[\s\\]/.test(input)) return null
  try {
    const literal = (/^[a-f\d:]+$/i.test(input) && input.includes('::')) || input.split(':').length === 8
    const url = new URL(
      /^https?:\/\//i.test(input) ? input : 'https://' + (literal ? '[' + input + ']' : input)
    )
    if (
      url.username ||
      url.password ||
      !url.hostname ||
      (input.includes('://') && !/^https?:\/\//i.test(input))
    )
      return null
    const host = url.hostname.replace(/\.$/, '')
    if (
      !host.startsWith('[') &&
      (!host.includes('.') ||
        host.length > 253 ||
        !host.split('.').every((x) => /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/i.test(x)))
    )
      return null
    return { host, url }
  } catch {
    return null
  }
}
export const reviewHost = (value) => parsed(value)?.host || ''
function flag(value) {
  return value === true || String(value).toLowerCase() === 'true'
}
export function reportLabels(record) {
  return {
    undocumented: flag(record.undocumented) || record.visibility === 'Undocumented',
    jsSecretReported: flag(record.jsSecretReported),
  }
}
function collect(map, id, name, assessment, extra = {}) {
  if (!map.has(id)) map.set(id, { id, name, at: assessment.at, assessments: [], ...extra })
  const item = map.get(id)
  if (!item.assessments.includes(assessment.id)) item.assessments.push(assessment.id)
  item.at = Math.max(item.at, assessment.at)
  return item
}
export function reviewRecords(assessments, host, project = '') {
  const hosts = new Map(),
    endpoints = new Map(),
    flags = new Map(),
    sources = []
  const allowChildren = !/^[\d.]+$/.test(host) && !host.startsWith('[')
  const matches = (name) => !!host && (name === host || (allowChildren && name?.endsWith('.' + host)))
  for (const a of assessments) {
    if (project && a.project !== project) continue
    let included = false
    for (const asset of a.assets) {
      const label = reviewHost(asset.name)
      if (matches(label)) {
        collect(hosts, label, label, a, { type: label === host ? 'Exact match' : 'Subdomain' })
        included = true
      }
      for (const row of asset.urls) {
        const stored = parsed(row.name)
        if (!stored || !matches(stored.host)) continue
        included = true
        collect(hosts, stored.host, stored.host, a, {
          type: stored.host === host ? 'Exact match' : 'Subdomain',
        })
        // Omit query parameters, fragments, credentials, notes and raw evidence.
        const route = stored.url.origin + stored.url.pathname
        const method = /^(GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS)$/i.test(row.method)
          ? row.method.toUpperCase()
          : 'Unknown'
        const id = method + ' ' + route
        const item = collect(endpoints, id, route, a, { method, labels: [] })
        const labels = reportLabels(row)
        for (const [field, title] of [
          ['undocumented', 'Undocumented'],
          ['jsSecretReported', 'JS secret reported'],
        ]) {
          if (!labels[field]) continue
          if (!item.labels.includes(title)) item.labels.push(title)
          collect(flags, id + ' ' + field, route, a, { method, flag: title })
        }
      }
    }
    if (included)
      sources.push({ id: a.id, source: a.source, at: a.at, project: a.project, assessments: [a.id] })
  }
  return [[...hosts.values()], [...endpoints.values()], [...flags.values()], sources]
}
