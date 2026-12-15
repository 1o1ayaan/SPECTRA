import { useState } from 'react'
import { List, Columns3, Download, ChevronDown } from 'lucide-react'
import { Btn, Menu, Mark, Modes, Panel, Badge, Empty, Head } from '../components/ui'
import { Filters, useRows } from '../components/Filters'
import Table from '../components/Table'
import { date, colors, levels, states, unique } from '../services/model'
import { exportData } from '../services/export'
import { useW, useMemory } from '../services/workspace'
export default function Findings({ assessment, project }) {
  const { findings, assessments, names, db, mark, show, status } = useW(),
    [mode, set] = useMemory('findingsMode', 'Table'),
    [over, hover] = useState('')
  const a = assessments.find((a) => a.id === assessment)
  const data = a
    ? a.findings.map((r) => ({ ...r, at: a.at, assessment, project: a.project, source: a.source }))
    : findings
  const state = useRows('findings', data, project, assessment),
    rows = state.matches
  const view = (r) => show('finding', r, assessment ? 'snapshot' : null)
  const severity = (r) => <Badge color={colors[levels.indexOf(r.severity)]}>{r.severity}</Badge>
  const bookmark = (r) => <Mark active={db.marks.includes(r.id)} run={() => mark(r)} />
  const menu = (rs, clear) => (
    <Menu
      items={states.map((s) => [
        s,
        () => {
          status(rs, s)
          clear?.()
        },
      ])}
    >
      <button className="btn">
        {clear ? 'Update status' : rs[0].status}
        <ChevronDown />
      </button>
    </Menu>
  )
  return (
    <div className="stack">
      {!assessment && !project && (
        <Head title="Findings" sub={rows.length + ' recorded findings'}>
          <Btn icon={Download} onClick={() => exportData('Findings', rows)}>
            Export
          </Btn>
        </Head>
      )}
      <Filters
        state={state}
        fields={['project', 'severity', ['status', 'statuses', states], 'source', 'range']}
        placeholder="Search title, asset or ID…"
      >
        {!assessment && (
          <Modes
            value={mode}
            onChange={set}
            items={[
              ['Table', List],
              ['Kanban', Columns3],
            ]}
          />
        )}
      </Filters>
      {assessment || mode === 'Table' ? (
        <Panel>
          <Table
            id={'findings' + assessment + project}
            custom
            bulk={assessment ? null : menu}
            rows={rows}
            open={view}
            cols={[
              ['Title', 'name', (r) => <b>{r.name}</b>],
              ['Finding ID', 'id'],
              ['Severity', (r) => levels.indexOf(r.severity), severity],
              ['Project', (r) => names[r.project]],
              ['Asset', 'asset'],
              ['Source', 'source'],
              ['Status', 'status', (r) => (assessment ? r.status : menu([r]))],
              ['First recorded', 'at', (r) => date(r.at)],
              ['Last updated', (r) => r.updated || r.at, (r) => date(r.updated || r.at)],
              ['Actions', null, bookmark],
            ]}
          />
        </Panel>
      ) : (
        <div className="board">
          {states.map((s) => {
            const items = rows.filter((r) => r.status === s)
            return (
              <div
                className={'lane ' + (over === s ? 'dragover' : '')}
                key={s}
                onDragOver={(e) => {
                  e.preventDefault()
                  hover(s)
                }}
                onDragLeave={() => hover('')}
                onDrop={(e) => {
                  e.preventDefault()
                  hover('')
                  const f = rows.find((r) => r.id === e.dataTransfer.getData('text/plain'))
                  if (f && f.status !== s) status([f], s)
                }}
              >
                <div className="bar px-2 py-3">
                  <h3>{s}</h3>
                  <span className="tag">{items.length}</span>
                </div>
                {items.map((r) => (
                  <div
                    className="panel p-3 mb-3"
                    key={r.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', r.id)}
                    onDragEnd={() => hover('')}
                  >
                    <div className="bar">
                      {severity(r)}
                      {bookmark(r)}
                    </div>
                    <button className="text-left minilink w-full" onClick={() => view(r)}>
                      <h3 className="my-2">{r.name}</h3>
                      <p className="muted truncate">{r.asset}</p>
                      <small className="muted">
                        {names[r.project]} · {r.id}
                      </small>
                    </button>
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
