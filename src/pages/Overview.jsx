import { useState } from 'react'
import {
  FolderKanban,
  FileCheck2,
  Boxes,
  Bug,
  ShieldAlert,
  CircleCheck,
  CalendarDays,
  Upload,
  Download,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  FileText,
  Layers,
  ChevronRight,
} from 'lucide-react'
import { Btn, Head, Panel, Select, Badge, Empty, Menu } from '../components/ui'
import { Spark, ActivityChart, Distribution, Bars } from '../components/charts'
import Table from '../components/Table'
import { date, day } from '../services/model'
import { useW } from '../services/workspace'
import { exportData } from '../services/export'
const stats = [
  ['Total projects', FolderKanban, 'projects', 'var(--accent)'],
  ['Assessments', FileCheck2, 'assessments', '#60a5fa'],
  ['Recorded assets', Boxes, 'assets', '#a78bfa'],
  ['Total findings', Bug, 'findings', '#f9ac53'],
  ['Critical findings', ShieldAlert, 'findings?severity=Critical', '#f43f5e'],
  ['Resolved', CircleCheck, 'findings?status=Resolved', 'var(--accent)'],
]
function counts(rows) {
  return [
    new Set(rows.map((a) => a.project)).size,
    rows.length,
    rows.reduce((s, a) => s + a.assets.length, 0),
    rows.length ? rows.flatMap((a) => a.findings).length : 0,
    rows.flatMap((a) => a.findings).filter((f) => f.severity === 'Critical').length,
    rows.flatMap((a) => a.findings).filter((f) => f.status === 'Resolved').length,
  ]
}
export default function Overview() {
  const { projects, assessments, findings, db, go, names, show } = useW(),
    [range, set] = useState(90),
    [pid, choose] = useState('')
  const now = Date.now(),
    span = +range * day,
    start = now - span,
    all = assessments.filter((a) => !pid || a.project === pid),
    rows = all.filter((a) => a.at >= start),
    prev = all.filter((a) => a.at < start && a.at >= start - span)
  const fs = findings.filter((f) => rows.some((a) => a.id === f.assessment)),
    assets = rows.flatMap((a) => a.assets)
  const ps = projects.filter(
    (p) => (!pid || p.id === pid) && (p.at >= start || rows.some((a) => a.project === p.id))
  )
  const values = counts(rows),
    previous = counts(prev)
  previous[0] = projects.filter(
    (p) =>
      (!pid || p.id === pid) &&
      ((p.at >= start - span && p.at < start) || prev.some((a) => a.project === p.id))
  ).length
  previous[5] = findings.filter(
    (f) => f.status === 'Resolved' && prev.some((a) => a.id === f.assessment)
  ).length
  values[0] = ps.length
  values[5] = fs.filter((f) => f.status === 'Resolved').length
  const resolved = new Set(fs.filter((f) => f.status === 'Resolved').map((f) => f.id))
  const n = Math.min(24, +range),
    points = Array.from({ length: n }, (_, i) => {
      const t = start + (i * span) / n,
        group = rows.filter((a) => a.at >= t && a.at < t + span / n),
        v = counts(group)
      v[0] = ps.filter(
        (p) => (p.at >= t && p.at < t + span / n) || group.some((a) => a.project === p.id)
      ).length
      v[5] = group.flatMap((a) => a.findings).filter((f) => resolved.has(f.id)).length
      return {
        date: new Date(t + span / n - 1).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        Assessments: v[1],
        Assets: v[2],
        Findings: v[3],
        Resolved: v[5],
        v,
      }
    })
  const logs = db.logs.filter((l) => l.at >= start && (!pid || l.project === pid)).slice(0, 6)
  const link = (page) =>
    go('/' + page + (page.includes('?') ? '&' : '?') + 'project=' + pid + '&range=' + range)
  return (
    <div className="stack">
      <Head title="Overview">
        <Select
          icon={CalendarDays}
          label="Period"
          value={range}
          onChange={set}
          options={[7, 30, 60, 90].map((n) => [n, 'Last ' + n + ' days'])}
        />
        <Select
          icon={FolderKanban}
          label="Project"
          value={pid}
          onChange={choose}
          options={[['', 'All projects'], ...projects.map((p) => [p.id, p.name])]}
        />
        <Btn
          icon={Download}
          onClick={() =>
            exportData('Overview', {
              range,
              projects: ps,
              assessments: rows,
              findings: fs,
              activity: logs,
            })
          }
        >
          Export
        </Btn>
        <Btn icon={Upload} kind="primary" onClick={() => go('/import?project=' + pid)}>
          Import report
        </Btn>
      </Head>
      <div className="stats panel">
        {stats.map(([name, I, path, color], i) => {
          let delta = values[i] - previous[i],
            D = delta < 0 ? ArrowDownRight : ArrowUpRight
          return (
            <button
              key={name}
              onClick={() => link(path)}
              title={name + ' • Previous ' + range + ' days: ' + previous[i]}
            >
              <span>
                <I style={{ color }} />
                {name}
              </span>
              <div>
                <b>{values[i]}</b>
                <Spark color={color} values={points.map((p) => p.v[i])} />
              </div>
              <small>
                <em
                  style={{
                    color:
                      delta === 0 ? 'var(--secondary)' : i === 4 || i === 3 ? color : 'var(--accent)',
                  }}
                >
                  <D />
                  {Math.abs(delta)}
                </em>{' '}
                vs prev. period
              </small>
            </button>
          )
        })}
      </div>
      <div className="chartgrid">
        <ActivityChart data={points} />
        <Distribution rows={fs} click={(s) => link('findings?severity=' + s)} />
      </div>
      <Panel
        title="Recent assessments"
        action={
          <Btn kind="ghost accent" onClick={() => link('assessments')}>
            View history <ArrowRight />
          </Btn>
        }
      >
        <Table
          id="recent"
          compact
          rows={rows.slice(0, 6)}
          open={(a) => go('/assessments/' + a.id)}
          cols={[
            [
              'Assessment name',
              'name',
              (a) => (
                <div className="row">
                  <FileText className="muted" />
                  <b>{a.name}</b>
                </div>
              ),
            ],
            ['Project', (a) => names[a.project]],
            ['Source', 'source', (a) => <span className="tag mono">{a.source}</span>],
            ['Date', 'at', (a) => date(a.at)],
            ['Assets', (a) => a.assets.length],
            ['Findings', (a) => a.findings.length],
            ['Status', 'status', (a) => <Badge>{a.status}</Badge>],
            [
              '',
              null,
              (a) => (
                <Menu
                  items={[
                    ['Quick preview', () => show('preview', a)],
                    ['Open assessment', () => go('/assessments/' + a.id)],
                    ['Compare', () => go('/compare?a=' + a.id)],
                  ]}
                />
              ),
            ],
          ]}
        />
      </Panel>
      <div className="twocol">
        <Bars title="Asset distribution" rows={assets} field="type" />
        <Bars title="Remediation progress" rows={fs} field="status" />
        <Panel title="Recently updated projects">
          {ps
            .sort((a, b) => b.updated - a.updated)
            .slice(0, 6)
            .map((p) => (
              <button key={p.id} className="line" onClick={() => go('/projects/' + p.id)}>
                <Layers />
                {p.name}
                <small className="ml-auto muted">{date(p.updated)}</small>
                <ChevronRight />
              </button>
            ))}
          {!ps.length && <Empty />}
        </Panel>
        <Panel
          title="Recent activity"
          action={
            <Btn kind="ghost" onClick={() => link('activity')}>
              All logs <ArrowRight />
            </Btn>
          }
        >
          {logs.map((l) => (
            <button
              className="line"
              key={l.id}
              onClick={() => go('/activity?q=' + encodeURIComponent(l.name))}
            >
              <i className="dot accent" />
              <div className="truncate">
                {l.action} <span className="muted">{l.name}</span>
              </div>
              <small className="ml-auto muted shrink-0">{date(l.at)}</small>
            </button>
          ))}
          {!logs.length && <Empty />}
        </Panel>
      </div>
    </div>
  )
}
