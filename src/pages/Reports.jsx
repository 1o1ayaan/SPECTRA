import { useState, lazy } from 'react'
import { useW, useMemory } from '../services/workspace'
import { date, size, unique } from '../services/model'
import { reportFile } from '../services/export'
import { Btn, Head, Panel, Mark, Menu, Select, Modes, Empty } from '../components/ui'
import { Filters, useRows } from '../components/Filters'
import Table from '../components/Table'
import { Upload, List, LayoutGrid, FileText, Download, Trash2 } from 'lucide-react'
const Viewer = lazy(() => import('../components/Viewer'))
export function Raw({ reports }) {
  const [id, set] = useState(''),
    r = reports.find((r) => r.id === id) || reports[0]
  return r ? (
    <div className="stack">
      <div className="row">
        <Select
          label="Original file"
          options={reports.map((r) => [r.id, r.name])}
          value={r.id}
          onChange={set}
        />
      </div>
      <Viewer report={r} key={r.id} />
    </div>
  ) : (
    <Empty>No original files</Empty>
  )
}
export default function Reports({ project, assessment }) {
  const { reports, go, show, names, db, assessments, mark, update, trash } = useW(),
    [mode, set] = useMemory('reportsMode', 'List'),
    [tab, choose] = useState('Library')
  const state = useRows('reports', reports, project, assessment),
    open = (r) => show('report', r)
  const rows = state.matches
    .filter(
      (r) =>
        assessment ||
        (!!r.archived === (tab === 'Archived') && (tab !== 'Favorites' || db.marks.includes(r.id)))
    )
    .sort((a, b) => b.at - a.at)
    .slice(0, tab === 'Recent' ? 10 : undefined)
  function actions(r) {
    return (
      <div className="row gap-0">
        <Mark active={db.marks.includes(r.id)} run={() => mark(r)} star />
        <Btn icon={Download} label="Download" kind="ghost" onClick={() => reportFile(r)} />
        <Menu
          items={[
            ['Preview', () => open(r)],
            ['Open assessment', () => go('/assessments/' + r.assessment)],
            ['Rename or organize', () => show('edit', r, 'reports')],
            [
              r.archived ? 'Restore' : 'Archive',
              () =>
                update(
                  'reports',
                  r,
                  { archived: !r.archived },
                  r.archived ? 'Report restored' : 'Report archived'
                ),
            ],
            ['Move to trash', () => trash([r]), Trash2, true],
          ]}
        />
      </div>
    )
  }
  return (
    <div className="stack">
      {!project && !assessment && (
        <Head title="Report Library">
          <Btn icon={Upload} kind="primary" onClick={() => go('/import')}>
            Import report
          </Btn>
        </Head>
      )}
      <Filters
        state={state}
        fields={[
          'project',
          'source',
          ['folder', 'folders', unique(reports.map((r) => r.folder))],
          ['type', 'formats', unique(reports.map((r) => r.type))],
        ]}
        placeholder="Search files, tags or IDs…"
      >
        {!assessment && (
          <Select
            label="Collection"
            value={tab}
            onChange={choose}
            options={['Library', 'Favorites', 'Recent', 'Archived']}
          />
        )}
        <Modes
          value={mode}
          onChange={set}
          items={[
            ['List', List],
            ['Grid', LayoutGrid],
          ]}
        />
      </Filters>
      {mode === 'List' ? (
        <Panel>
          <Table
            id={'reports' + project + assessment}
            rows={rows}
            open={open}
            cols={[
              [
                'Report name',
                'name',
                (r) => (
                  <div className="row">
                    <FileText />
                    <b>{r.name}</b>
                  </div>
                ),
              ],
              ['Type', 'type'],
              ['Source', 'source'],
              ['Folder', 'folder'],
              ['Project', (r) => names[r.project]],
              ['Assessment', 'assessment'],
              ['Created', 'at', (r) => date(r.at)],
              ['Size', 'size', (r) => size(r.size)],
              ['Actions', null, actions],
            ]}
          />
        </Panel>
      ) : rows.length ? (
        <div className="cards">
          {rows.map((r) => (
            <Panel key={r.id} className="pad stack">
              <div className="bar">
                <span className="tag mono">{r.type}</span>
                {actions(r)}
              </div>
              <button className="stack text-left minilink" onClick={() => open(r)}>
                <h2>{r.name}</h2>
                <span className="muted">
                  {names[r.project]} · {r.source} · {r.folder}
                </span>
                <small>
                  {date(r.at)} · {size(r.size)}
                </small>
              </button>
            </Panel>
          ))}
        </div>
      ) : (
        <Empty />
      )}
    </div>
  )
}
