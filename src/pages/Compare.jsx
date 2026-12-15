import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowLeftRight, Download } from 'lucide-react'
import { BarChart, Bar, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts'
import { useW } from '../services/workspace'
import { compare, date, dist, levels, unique } from '../services/model'
import { exportData } from '../services/export'
import { Head, Btn, SearchBox, Select, Panel, Empty, Badge, Menu } from '../components/ui'
function SelectSide({ side, r, other, choose }) {
  const { assessments, names, go } = useW(),
    [q, set] = useState('')
  const rows = assessments.filter(
    (x) =>
      x.id !== other?.id &&
      [x.name, x.id, names[x.project]].join(' ').toLowerCase().includes(q.toLowerCase())
  )
  return (
    <Panel className="pad stack">
      <h2>Assessment {side}</h2>
      <div className="row">
        <SearchBox placeholder={'Search assessment ' + side} value={q} onChange={set} />
        <Select
          label={'Assessment ' + side}
          options={[
            ['', rows.length ? 'Select assessment' : 'No matches'],
            ...rows.map((x) => [x.id, x.name + ' · ' + x.id]),
          ]}
          value={r?.id || ''}
          onChange={(v) => {
            choose(v)
            set('')
          }}
        />
      </div>
      {r && (
        <>
          <div>
            <button className="link" onClick={() => go('/assessments/' + r.id)}>
              {r.name}
            </button>
            <p className="muted">
              {names[r.project]} · {date(r.at)} · {r.id}
            </p>
          </div>
          <div className="totals">
            {['Assets', 'Findings', 'Resolved', 'Technologies'].map((k, i) => (
              <div key={k}>
                <b>
                  {
                    [
                      r.assets.length,
                      r.findings.length,
                      r.findings.filter((f) => f.status === 'Resolved').length,
                      unique(r.assets.flatMap((a) => a.tech.map((t) => t.name))).length,
                    ][i]
                  }
                </b>
                <small>{k}</small>
              </div>
            ))}
          </div>
        </>
      )}
    </Panel>
  )
}
export default function Compare() {
  const { assessments } = useW(),
    [params, set] = useSearchParams(),
    [filter, change] = useState(''),
    [kind, pick] = useState(''),
    [q, search] = useState('')
  const a = assessments.find((x) => x.id === params.get('a')) || assessments[0],
    b =
      assessments.find((x) => x.id === params.get('b')) ||
      assessments.find((x) => x.id !== a?.id && x.project === a?.project) ||
      assessments.find((x) => x.id !== a?.id)
  if (!a || !b || a.id === b.id) return <Empty>Save two different assessments to compare them.</Empty>
  const rows = compare(a, b),
    shown = rows.filter(
      (r) =>
        (!filter || r.change === filter) &&
        (!kind || r.kind === kind) &&
        r.name.toLowerCase().includes(q.toLowerCase())
    )
  const chart = levels.map((name, i) => ({ name, A: dist(a.findings)[i], B: dist(b.findings)[i] }))
  const changes = ['New', 'No longer recorded', 'Resolved', 'Severity changed', 'Updated', 'Unchanged']
  const output = {
    A: { name: a.name, id: a.id, date: date(a.at) },
    B: { name: b.name, id: b.id, date: date(b.at) },
    chart,
    differences: rows,
  }
  return (
    <div className="stack">
      <Head title="Report Comparison">
        <Btn icon={ArrowLeftRight} onClick={() => set({ a: b.id, b: a.id })}>
          Swap
        </Btn>
        <Menu
          items={[
            ['Export JSON', () => exportData('Comparison', output)],
            ['Export PDF', () => exportData('Comparison', output, true)],
          ]}
        >
          <button className="btn">
            <Download />
            Export comparison
          </button>
        </Menu>
      </Head>
      <div className="twocol">
        <SelectSide side="A" r={a} other={b} choose={(v) => v && set({ a: v, b: b.id })} />
        <SelectSide side="B" r={b} other={a} choose={(v) => v && set({ a: a.id, b: v })} />
      </div>
      <div className="changeSummary panel">
        {changes.map((label) => (
          <button
            key={label}
            aria-pressed={filter === label}
            onClick={() => {
              change(filter === label ? '' : label)
              pick('Finding')
            }}
          >
            <small>{label}</small>
            <b>{rows.filter((r) => r.kind === 'Finding' && r.change === label).length}</b>
          </button>
        ))}
      </div>
      <Panel title="Findings by severity">
        <div className="h-52 pr-4">
          <ResponsiveContainer>
            <BarChart data={chart}>
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--secondary)' }} />
              <YAxis allowDecimals={false} />
              <Tooltip
                cursor={{ fill: 'var(--hover)' }}
                contentStyle={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
              />
              <Legend />
              <Bar isAnimationActive={false} dataKey="A" fill="#60a5fa" maxBarSize={48} />
              <Bar isAnimationActive={false} dataKey="B" fill="var(--accent)" maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <div className="row">
        <SearchBox value={q} onChange={search} placeholder="Search differences…" />
        <Select
          label="Record type"
          value={kind}
          onChange={pick}
          options={[['', 'All records'], 'Finding', 'Asset', 'Technology']}
        />
        <Select
          label="Change"
          value={filter}
          onChange={change}
          options={[['', 'All changes'], ...changes]}
        />
        <span className="muted">{shown.length} records</span>
      </div>
      <Panel>
        {shown.map((r) => (
          <details key={r.id} className="difference">
            <summary>
              <div className="bar">
                <div>
                  <small className="muted">{r.kind}</small>
                  <h3>{r.name}</h3>
                </div>
                <Badge
                  color={
                    r.change === 'New'
                      ? '#60a5fa'
                      : r.change === 'Resolved'
                        ? 'var(--accent)'
                        : r.change === 'Unchanged'
                          ? 'var(--secondary)'
                          : '#f97316'
                  }
                >
                  {r.change}
                </Badge>
              </div>
            </summary>
            <div className="tablebox mt-4">
              <table className="diffTable">
                <thead>
                  <tr>
                    <th>Field</th>
                    <th>Assessment A</th>
                    <th>Assessment B</th>
                  </tr>
                </thead>
                <tbody>
                  {unique([...Object.keys(r.x || {}), ...Object.keys(r.y || {})]).map((field) => (
                    <tr key={field}>
                      <td className="capitalize">{field}</td>
                      {[r.x, r.y].map((v, i) => (
                        <td
                          key={i}
                          className={
                            JSON.stringify(r.x?.[field]) !== JSON.stringify(r.y?.[field])
                              ? 'changed'
                              : ''
                          }
                        >
                          <pre>
                            {v?.[field] === undefined
                              ? 'Not recorded'
                              : typeof v[field] === 'object'
                                ? JSON.stringify(v[field], null, 2)
                                : String(v[field])}
                          </pre>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        ))}
        {!shown.length && <Empty />}
      </Panel>
    </div>
  )
}
