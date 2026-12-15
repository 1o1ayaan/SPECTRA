import { useParams, useLocation } from 'react-router-dom'
import { lazy, useEffect } from 'react'
import { ArrowLeft, GitCompare, Download, Upload } from 'lucide-react'
import { useW, useTab } from '../services/workspace'
import { date, time, size } from '../services/model'
import { exportData } from '../services/export'
import { Head, Panel, Details as Info, Btn, Badge, Empty, Mark, Tabs, Menu } from '../components/ui'
import { Distribution, Bars } from '../components/charts'
import Notes from '../components/Notes'
import { ProjectForm, ProjectMenu } from './Projects'
import History, { AssessmentMenu } from './History'
import Reports, { Raw } from './Reports'
const Inventory = lazy(() => import('./Inventory')),
  Findings = lazy(() => import('./Findings')),
  Records = lazy(() => import('./Records'))
export default function Details({ kind }) {
  const location = useLocation(),
    w = useW(),
    { id } = useParams(),
    { db, go, mark, names, log, show } = w,
    isA = kind === 'assessments',
    r = w[kind].find((r) => r.id === id)
  const tabs = isA
    ? [
        'Summary',
        'Assets',
        'Subdomains',
        'Technologies',
        'Endpoints',
        'Findings',
        'Evidence',
        'Source Reports',
        'Raw Data',
        'Notes',
        'Timeline',
      ]
    : ['Overview', 'Assessments', 'Assets', 'Findings', 'Reports', 'Notes', 'Activity', 'Settings']
  const [tab, set] = useTab(tabs)
  useEffect(() => {
    if (r) log(isA ? 'Assessment' : 'Project', r, isA ? 'Assessment opened' : 'Project opened')
  }, [id])
  if (!r)
    return (
      <Empty>
        Record unavailable<Btn onClick={() => go('/' + kind)}>Return to {kind}</Btn>
      </Empty>
    )
  const scope = isA ? { assessment: id } : { project: id },
    related = (x) => (isA ? x.assessment === id : x.project === id)
  const reports = w.reports.filter(related),
    assets = isA ? r.assets : w.assets.filter(related),
    findings = isA ? r.findings : w.findings.filter(related),
    assessments = w.assessments.filter((a) => (isA ? a.id === id : related(a)))
  const summary = {
    ...r,
    assessments: !isA ? assessments : undefined,
    reports,
    notes: db.notes.filter((n) => n.parent === id),
  }
  return (
    <div className="stack">
      <div className="row">
        <Btn icon={ArrowLeft} kind="ghost" onClick={() => go(location.state?.from || '/' + kind)}>
          {isA ? 'Assessment History' : 'Projects'}
        </Btn>
        <code className="muted">{id}</code>
        <Badge>{r.status || (r.archived ? 'Archived' : 'Active')}</Badge>
      </div>
      <Head
        title={r.name}
        sub={isA ? [names[r.project], date(r.at), time(r.at), r.source].join(' · ') : r.description}
      >
        <Mark active={db.marks.includes(id)} run={() => mark(r)} star={!isA} />
        {isA ? (
          <Btn icon={GitCompare} onClick={() => go('/compare?a=' + id)}>
            Compare
          </Btn>
        ) : (
          <Btn icon={Upload} kind="primary" onClick={() => go('/import?project=' + id)}>
            Import report
          </Btn>
        )}
        <Menu
          items={[
            ['JSON snapshot', () => exportData(r.name, summary, false, r)],
            ['PDF report', () => exportData(r.name, summary, true, r)],
          ]}
        >
          <button className="btn">
            <Download />
            Export
          </button>
        </Menu>
        {isA ? <AssessmentMenu r={r} /> : <ProjectMenu r={r} />}
      </Head>
      <Tabs items={tabs} value={tab} onChange={set} />
      {tab === tabs[0] && (
        <>
          <div className="twocol">
            <Panel className="pad stack">
              <h2>{isA ? 'Snapshot details' : 'Project details'}</h2>
              {isA && <p className="muted">{r.description}</p>}
              <Info
                items={{
                  Created: date(r.at) + ' · ' + time(r.at),
                  [isA ? 'Project' : 'Tags']: isA ? (
                    <button className="link" onClick={() => go('/projects/' + r.project)}>
                      {names[r.project]}
                    </button>
                  ) : (
                    r.tags
                  ),
                  Assessments: assessments.length,
                  Assets: assets.length,
                  Findings: findings.length,
                  'Source reports': reports.length,
                  'Recorded size': size(assessments.reduce((s, x) => s + x.size, 0)),
                }}
              />
            </Panel>
            <Distribution rows={findings} click={() => set('Findings')} />
            <Bars title="Asset categories" rows={assets} field="type" />
            <Bars title="Report sources" rows={reports} field="source" />
          </div>
          <Panel title={isA ? 'Assessment timeline' : 'Project activity'}>
            {db.logs
              .filter(related)
              .slice(0, 6)
              .map((l) => (
                <div key={l.id} className="line">
                  <i className="dot accent" />
                  {l.action}
                  <small className="ml-auto muted">
                    {date(l.at)} · {time(l.at)}
                  </small>
                </div>
              ))}
          </Panel>
        </>
      )}
      {tab === 'Assessments' && <History project={id} />}
      {['Assets', 'Subdomains', 'Technologies', 'Endpoints'].includes(tab) && (
        <Inventory key={tab} kind={tab.toLowerCase()} {...scope} />
      )}
      {tab === 'Findings' && <Findings {...scope} />}
      {tab === 'Evidence' && (
        <>
          <Panel title="Recorded evidence">
            {findings.map((f) => (
              <div key={f.id} className="line">
                <div>
                  <b>{f.name}</b>
                  <pre className="muted mt-2">{f.evidence}</pre>
                </div>
              </div>
            ))}
            {reports.map((x) => (
              <button key={x.id} className="line" onClick={() => show('report', x)}>
                {x.name}
                <span className="ml-auto tag">{x.type}</span>
              </button>
            ))}
          </Panel>
          <Notes parent={r} />
        </>
      )}
      {tab.endsWith('Reports') && <Reports {...scope} />}
      {tab === 'Raw Data' && <Raw reports={reports} />}
      {tab === 'Notes' && <Notes parent={r} />}
      {['Activity', 'Timeline'].includes(tab) && <Records kind="activity" {...scope} />}
      {tab === 'Settings' && (
        <Panel className="pad">
          <ProjectForm r={r} close={() => set('Overview')} />
        </Panel>
      )}
    </div>
  )
}
