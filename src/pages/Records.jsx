import { useW } from '../services/workspace'
import { date, time, unique } from '../services/model'
import { Head, Panel, Btn, Empty, Mark } from '../components/ui'
import Table from '../components/Table'
import { Filters, useRows } from '../components/Filters'
import { Download, RotateCcw, Trash2 } from 'lucide-react'
import { exportData } from '../services/export'
export function openRecord(r, { go, show }) {
  if (!r) return
  if (r.kind === 'reports' || r.kind === 'assets' || r.kind === 'findings')
    show({ reports: 'report', assets: 'asset', findings: 'finding' }[r.kind], r)
  else go('/' + r.kind + '/' + r.id)
}
export default function Records({ kind, project, assessment }) {
  const w = useW(),
    { db, records, show, trash, mark, names } = w
  const logs = kind === 'activity',
    bin = kind === 'trash'
  const rows = logs
    ? db.logs
    : bin
      ? ['projects', 'assessments', 'reports'].flatMap((kind) =>
          db[kind].filter((r) => r.deleted).map((r) => ({ ...r, kind }))
        )
      : records.filter((r) => db.marks.includes(r.id))
  const state = useRows(kind, rows, project, assessment)
  const actions = (rs) => (
    <div className="row">
      <Btn
        icon={RotateCcw}
        onClick={() => {
          let ids = new Set(rs.flatMap((r) => [r.project, r.assessment]))
          trash([...rs, ...rows.filter((r) => ids.has(r.id) && !rs.includes(r))], 'restore')
        }}
      >
        Restore
      </Btn>
      <Btn icon={Trash2} label="Delete permanently" onClick={() => show('purge', rs)} />
    </div>
  )
  const title = logs ? 'Activity Logs' : bin ? 'Trash' : 'Bookmarks'
  return (
    <div className="stack">
      {!assessment && !project && (
        <Head
          title={title}
          sub={bin ? 'Restoring a record also restores its parent project and assessment.' : undefined}
        >
          {logs && (
            <Btn icon={Download} onClick={() => exportData('Activity logs', state.matches)}>
              Export logs
            </Btn>
          )}
        </Head>
      )}
      <Filters
        state={state}
        placeholder={'Search ' + title.toLowerCase() + '…'}
        fields={
          logs
            ? ['project', 'range', ['category', 'categories', unique(rows.map((r) => r.category))]]
            : [['kind', 'categories', unique(rows.map((r) => r.kind))]]
        }
        dates={logs}
      />
      {logs ? (
        <div className="timeline stack">
          {state.matches.slice(0, 100).map((l) => {
            const r = records.find((r) => r.id === l.record)
            return (
              <div key={l.id} className="bar">
                <div>
                  <div className="row">
                    <span className="tag">{l.category}</span>
                    <b>{l.action}</b>
                  </div>
                  <button
                    className="mt-1 muted minilink text-left"
                    disabled={!r}
                    onClick={() => openRecord(r, w)}
                  >
                    {l.name} · {l.record}
                  </button>
                </div>
                <code className="muted">
                  {date(l.at)} · {time(l.at)}
                </code>
              </div>
            )
          })}
          {state.matches.length > 100 && (
            <details>
              <summary>Earlier events ({state.matches.length - 100})</summary>
              <Panel>
                <Table
                  id="earlier"
                  rows={state.matches.slice(100)}
                  cols={[
                    ['Event', 'action'],
                    ['Category', 'category'],
                    ['Record', 'name'],
                    ['Date', 'at', (r) => date(r.at) + ' ' + time(r.at)],
                  ]}
                />
              </Panel>
            </details>
          )}
          {!state.matches.length && <Empty />}
        </div>
      ) : (
        <Panel>
          <Table
            id={kind}
            rows={state.matches}
            open={bin ? null : (r) => openRecord(r, w)}
            bulk={bin ? actions : null}
            cols={[
              ['Name', 'name'],
              ['Category', 'kind'],
              ['ID', 'id'],
              [
                'Original location',
                (r) => [names[r.project] || 'Projects', r.assessment].filter(Boolean).join(' / '),
              ],
              bin
                ? ['Deleted', 'deleted', (r) => date(r.deleted) + ' · ' + time(r.deleted)]
                : ['Recorded', 'at', (r) => date(r.at)],
              ['Actions', null, (r) => (bin ? actions([r]) : <Mark active run={() => mark(r)} />)],
            ]}
          />
        </Panel>
      )}
    </div>
  )
}
