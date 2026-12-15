import { useSearchParams } from 'react-router-dom'
import { useW, useMemory } from '../services/workspace'
import { day, has, levels, sources } from '../services/model'
import { Select, SearchBox, Btn } from './ui'
import { X } from 'lucide-react'
export function useRows(key, rows, project, assessment) {
  const [params] = useSearchParams()
  const [f, set] = useMemory('filter' + key + params + project + assessment, Object.fromEntries(params))
  const update = (k, v) => set((old) => ({ ...old, [k]: v }))
  const matches = rows.filter(
    (r) =>
      (!project || project === r.project) &&
      (!assessment || assessment === r.assessment) &&
      (!f.project || project || f.project === r.project) &&
      (!f.range || r.at >= Date.now() - day * Number(f.range)) &&
      (!f.from || r.at >= +new Date(f.from + 'T00:00')) &&
      (!f.until || r.at <= +new Date(f.until + 'T23:59:59.999')) &&
      (!f.severity || r.severity === f.severity || r.findings?.some((x) => x.severity === f.severity)) &&
      ['source', 'type', 'status', 'folder', 'category', 'method', 'kind'].every(
        (k) => !f[k] || String(r[k]) === f[k]
      ) &&
      has(
        [
          r.id,
          r.name,
          r.description,
          r.asset,
          r.assessment,
          r.tags,
          r.action,
          r.source,
          r.notes,
          r.text,
        ],
        f.q || ''
      )
  )
  return { matches, f, set, update, project, assessment }
}
export function Filters({ state, placeholder, fields = [], dates = false, children }) {
  const { f, set, update, project, assessment } = state,
    { projects } = useW()
  return (
    <div className="filters">
      <SearchBox value={f.q || ''} onChange={(v) => update('q', v)} placeholder={placeholder} />
      {fields.map((field) => {
        const [k, title, opts] = Array.isArray(field)
          ? field
          : {
              project: ['project', 'projects', projects.map((p) => [p.id, p.name])],
              source: ['source', 'sources', sources],
              severity: ['severity', 'severities', levels],
              range: ['range', 'dates', [7, 30, 60, 90].map((n) => [n, 'Last ' + n + ' days'])],
            }[field]
        return k === 'project' && (project || assessment) ? null : (
          <Select
            key={k}
            label={title}
            value={f[k] || ''}
            onChange={(v) => update(k, v)}
            options={[['', 'All ' + title], ...opts]}
          />
        )
      })}
      {dates && (
        <>
          <input
            aria-label="From date"
            type="date"
            value={f.from || ''}
            onChange={(e) => update('from', e.target.value)}
          />
          <span className="muted">to</span>
          <input
            aria-label="Through date"
            type="date"
            value={f.until || ''}
            onChange={(e) => update('until', e.target.value)}
          />
        </>
      )}
      {Object.values(f).some(Boolean) && <Btn icon={X} label="Clear filters" onClick={() => set({})} />}{' '}
      {children}
    </div>
  )
}
