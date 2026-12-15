import { useW, useMemory } from '../services/workspace'
import { date, time, size, colors, dist } from '../services/model'
import { exportData } from '../services/export'
import { Btn, Head, Menu, Mark, Panel, Badge, Modes, Empty } from '../components/ui'
import { useRows, Filters } from '../components/Filters'
import Table from '../components/Table'
import { List, History as Clock, Upload, Eye, GitCompare, Trash2, Download } from 'lucide-react'
export function AssessmentMenu({ r }) {
  const { go, show, trash } = useW()
  return (
    <Menu
      items={[
        ['Quick preview', () => show('preview', r)],
        ['Rename', () => show('edit', r, 'assessments')],
        ['Notes', () => go('/assessments/' + r.id + '?tab=Notes')],
        ['Compare', () => go('/compare?a=' + r.id)],
        ['Download snapshot', () => exportData(r.name, r, false, r)],
        ['Move to trash', () => trash([r]), Trash2, true],
      ]}
    />
  )
}
export default function History({ project }) {
  const { go, show, assessments, names, db, mark, trash } = useW(),
    [mode, set] = useMemory('historyMode', 'Table')
  const state = useRows('history', assessments, project),
    rows = state.matches,
    open = (a) => go('/assessments/' + a.id, { state: { from: location.pathname + location.search } })
  const actions = (r) => (
    <div className="row gap-0">
      <Btn kind="ghost" icon={Eye} label="Quick preview" onClick={() => show('preview', r)} />
      <Mark active={db.marks.includes(r.id)} run={() => mark(r)} />
      <AssessmentMenu r={r} />
    </div>
  )
  return (
    <div className="stack">
      {!project && (
        <Head title="Assessment History" sub={rows.length + ' saved assessments'}>
          <Btn icon={Upload} kind="primary" onClick={() => go('/import')}>
            Import report
          </Btn>
        </Head>
      )}
      <Filters
        state={state}
        placeholder="Search by name or ID…"
        fields={['project', 'source', 'severity', 'range']}
        dates
      >
        <Modes
          value={mode}
          onChange={set}
          items={[
            ['Table', List],
            ['Timeline', Clock],
          ]}
        />
      </Filters>
      {mode === 'Table' ? (
        <Panel className="historytable">
          <Table
            id={'history' + project}
            rows={rows}
            open={open}
            custom
            bulk={(rs, clear) => (
              <>
                <Btn
                  disabled={rs.length !== 2}
                  onClick={() => go('/compare?a=' + rs[0].id + '&b=' + rs[1].id)}
                  icon={GitCompare}
                >
                  Compare two
                </Btn>
                <Btn icon={Download} onClick={() => exportData('Assessments', rs)}>
                  Export
                </Btn>
                <Btn
                  onClick={() => {
                    trash(rs)
                    clear()
                  }}
                >
                  Move to trash
                </Btn>
              </>
            )}
            cols={[
              [
                'Assessment name',
                'name',
                (r) => (
                  <div className="stack gap-1">
                    <b title={r.name}>{r.name}</b>
                    <code className="embedded">{r.id}</code>
                  </div>
                ),
              ],
              ['Assessment ID', 'id', (r) => <code>{r.id}</code>],
              ['Project', (r) => names[r.project]],
              ['Source', 'source'],
              [
                'Date',
                'at',
                (r) => (
                  <div>
                    {date(r.at)}
                    <code className="embedded">{time(r.at)}</code>
                  </div>
                ),
              ],
              ['Time', (r) => time(r.at)],
              ['Assets', (r) => r.assets.length],
              ['Findings', (r) => r.findings.length],
              [
                'Severity',
                (r) => dist(r.findings).join(''),
                (r) => (
                  <div className="sevbar" title={dist(r.findings).join(' / ')}>
                    {dist(r.findings).map((n, i) =>
                      n ? <i key={i} style={{ background: colors[i], flex: n }} /> : null
                    )}
                  </div>
                ),
              ],
              ['Status', 'status', (r) => <Badge>{r.status}</Badge>],
              ['Size', 'size', (r) => size(r.size)],
              ['Actions', null, actions],
            ]}
          />
        </Panel>
      ) : (
        <div className="timeline stack">
          {rows.map((r) => (
            <div key={r.id} className="bar panel pad">
              <button className="text-left minilink" onClick={() => open(r)}>
                <small className="muted">
                  {date(r.at)} · {time(r.at)} · {r.id}
                </small>
                <h2 className="my-1">{r.name}</h2>
                <span className="muted">
                  {names[r.project]} · {r.source} · {r.assets.length} assets · {r.findings.length}{' '}
                  findings
                </span>
              </button>
              {actions(r)}
            </div>
          ))}
          {!rows.length && <Empty />}
        </div>
      )}
    </div>
  )
}
