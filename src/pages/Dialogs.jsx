import { useEffect, useState, lazy } from 'react'
import { Modal, Btn, Details, Select, Mark, Badge, Empty, Panel } from '../components/ui'
import { useW } from '../services/workspace'
import { date, time, size, states, colors, levels, dist } from '../services/model'
import { ProjectForm } from './Projects'
import Notes from '../components/Notes'
import { ArrowUpRight } from 'lucide-react'
const Viewer = lazy(() => import('../components/Viewer'))
const Palette = lazy(() => import('./Palette'))
export default function Dialogs() {
  const {
    modal,
    show,
    go,
    db,
    update,
    log,
    names,
    assets,
    findings,
    assessments,
    reports,
    mark,
    status,
    trash,
    pref,
    setPref,
  } = useW()
  const { type, r, extra } = modal,
    close = () => show(null)
  const [draft, set] = useState(r || {})
  useEffect(() => {
    if (type === 'report') log('Report', r, 'Report opened')
    if (type === 'notifications') setPref({ read: Date.now() })
  }, [])
  const nav = (path) => {
    close()
    go(path)
  }
  const anchor = (id) => (
    <button className="link" onClick={() => nav('/assessments/' + id)}>
      {assessments.find((a) => a.id === id)?.name || id}
    </button>
  )
  if (type === 'search') return <Palette close={close} />
  if (type === 'project')
    return (
      <Modal title={r ? 'Edit project' : 'New project'} close={close}>
        <ProjectForm r={r} close={close} />
      </Modal>
    )
  if (type === 'notifications')
    return (
      <Modal title="Notifications" close={close} drawer>
        {pref.notify ? (
          db.logs.slice(0, 15).map((l) => (
            <div key={l.id}>
              <b>{l.action}</b>
              <p>{l.name}</p>
              <small className="muted">
                {date(l.at)} · {time(l.at)}
              </small>
            </div>
          ))
        ) : (
          <Empty>Notifications are off</Empty>
        )}
        <Btn onClick={() => nav('/activity')}>View activity logs</Btn>
      </Modal>
    )
  if (type === 'edit')
    return (
      <Modal title={extra === 'reports' ? 'Organize report' : 'Rename assessment'} close={close}>
        {(extra === 'reports' ? ['name', 'folder', 'description', 'tags'] : ['name']).map((k) => (
          <label key={k} className="capitalize">
            {k}
            <input value={draft[k]} onChange={(e) => set({ ...draft, [k]: e.target.value })} />
          </label>
        ))}
        <Btn
          kind="primary"
          disabled={!draft.name.trim() || (extra === 'reports' && !draft.folder.trim())}
          onClick={async () => {
            if (await update(extra, r, draft, 'Record updated')) close()
          }}
        >
          Save changes
        </Btn>
      </Modal>
    )
  if (type === 'purge')
    return (
      <Modal title="Permanently delete?" close={close}>
        <p>
          This will erase {r.length} selected records and any linked child records and originals. This
          action cannot be undone.
        </p>
        <Btn
          kind="danger"
          onClick={async () => {
            if (await trash(r, 'purge')) close()
          }}
        >
          Delete permanently
        </Btn>
      </Modal>
    )
  if (type === 'report')
    return (
      <Modal title="Report preview" close={close} wide>
        <Viewer report={r} />
        <Details
          items={{
            Project: names[r.project],
            Assessment: anchor(r.assessment),
            Source: r.source,
            Created: date(r.at) + ' · ' + time(r.at),
            Folder: r.folder,
            Tags: r.tags,
            Description: r.description,
          }}
        />
      </Modal>
    )
  if (type === 'preview')
    return (
      <Modal title="Assessment preview" drawer close={close}>
        <h1>{r.name}</h1>
        <code>{r.id}</code>
        <Details
          items={{
            Project: names[r.project],
            Source: r.source,
            Created: date(r.at) + ' · ' + time(r.at),
            Assets: r.assets.length,
            Findings: r.findings.length,
            Size: size(r.size),
            Status: r.status,
          }}
        />
        {dist(r.findings).map((n, i) => (
          <div className="bar" key={i}>
            <Badge color={colors[i]}>{levels[i]}</Badge>
            {n}
          </div>
        ))}
        <Btn kind="primary" icon={ArrowUpRight} onClick={() => nav('/assessments/' + r.id)}>
          Open assessment
        </Btn>
      </Modal>
    )
  const isFinding = type === 'finding',
    live = extra === 'snapshot' ? r : findings.find((f) => f.id === r.id) || r
  const linked = assets.filter((a) => a.name === r.name && a.project === r.project)
  return (
    <Modal title={isFinding ? 'Finding details' : 'Asset details'} drawer close={close}>
      <div className="bar">
        <code>{r.id}</code>
        <Mark active={db.marks.includes(r.id)} run={() => mark(r)} />
      </div>
      <h1>{r.name}</h1>
      <Details
        items={{
          Project: names[r.project],
          Assessment: anchor(r.assessment),
          Source: r.source,
          Recorded: date(r.at),
          ...(isFinding
            ? {
                Asset: r.asset,
                Severity: <Badge color={colors[levels.indexOf(r.severity)]}>{r.severity}</Badge>,
                Status:
                  extra === 'snapshot' ? (
                    r.status
                  ) : (
                    <Select
                      label="Finding status"
                      options={states}
                      value={live.status}
                      onChange={(s) => status([live], s)}
                    />
                  ),
              }
            : {
                Type: r.type,
                Technologies: r.tech.map((t) => t.name + ' ' + t.version).join(', '),
                Endpoints: r.urls.map((u) => u.name).join(', '),
              }),
        }}
      />
      {isFinding ? (
        <>
          {Object.entries({
            Description: r.description,
            Evidence: r.evidence,
            Remediation: r.fix,
            References: r.reference,
          }).map(([k, v]) => (
            <div key={k}>
              <h3>{k}</h3>
              <pre className="mt-2 muted">{v || 'Not recorded'}</pre>
            </div>
          ))}
          <Panel title="Attachments">
            {reports
              .filter((x) => x.assessment === r.assessment)
              .map((x) => (
                <button key={x.id} className="line" onClick={() => show('report', x)}>
                  {x.name}
                </button>
              ))}
          </Panel>
          <Panel title="Status history">
            {extra !== 'snapshot' &&
              db.logs
                .filter((l) => l.record === r.id && l.category === 'Finding')
                .map((l) => (
                  <div key={l.id} className="line">
                    {l.action}
                    <small>
                      {date(l.at)} {time(l.at)}
                    </small>
                  </div>
                ))}
            <div className="line">
              {r.status === live.status
                ? assessments.find((a) => a.id === r.assessment)?.findings.find((x) => x.id === r.id)
                    ?.status
                : r.status}{' '}
              · {date(r.at)}
            </div>
          </Panel>
        </>
      ) : (
        <>
          <Panel title="Historical appearances">
            {linked.map((a) => (
              <div className="line" key={a.id}>
                {anchor(a.assessment)}
                <small className="ml-auto muted">{date(a.at)}</small>
              </div>
            ))}
          </Panel>
          <Panel title="Related findings">
            {findings
              .filter((f) => f.asset === r.name && f.project === r.project)
              .map((f) => (
                <button key={f.id} className="line" onClick={() => show('finding', f)}>
                  {f.name} · {f.id}
                </button>
              ))}
            {!findings.some((f) => f.asset === r.name && f.project === r.project) && <Empty />}
          </Panel>
        </>
      )}
      <Notes parent={r} />
    </Modal>
  )
}
