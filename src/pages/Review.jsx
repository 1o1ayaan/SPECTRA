import { useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  ClipboardList,
  Upload,
  Download,
  Globe,
  Route,
  Flag,
  Files,
  ChevronRight,
  HardDrive,
} from 'lucide-react'
import { Head, Panel, Select, Btn, Empty, SearchBox, Badge, Modal } from '../components/ui'
import Table from '../components/Table'
import { useW, useMemory } from '../services/workspace'
import { date, has } from '../services/model'
import { reviewHost, reviewRecords } from '../services/review'
import sample from '../../examples/endpoint-review.json?url'
import '../styles/review.css'
const steps = [
  ['Saved hosts', Globe],
  ['Endpoints', Route],
  ['Reported flags', Flag],
  ['Assessments', Files],
]
export default function Review() {
  const { assessments, projects, names, assets, go } = useW()
  const [saved, save] = useMemory('offlineReview', { host: '', project: '', step: 0 })
  const { host, project, step } = saved
  const [value, set] = useState(host),
    [problem, error] = useState(''),
    [q, search] = useState(''),
    [detail, inspect] = useState(null)
  const results = useMemo(
    () => (host ? reviewRecords(assessments, host, project) : null),
    [assessments, host, project]
  )
  const suggestions = useMemo(() => {
    const seen = new Set()
    return assets
      .filter((a) => !project || a.project === project)
      .flatMap((a) => {
        const h = reviewHost(a.name)
        if (!h || seen.has(h) || !['Domain', 'IP address'].includes(a.type)) return []
        seen.add(h)
        return [{ host: h, id: a.id, project: a.project, type: a.type }]
      })
      .slice(0, 6)
  }, [assets, project])
  function submit(raw) {
    const next = reviewHost(raw)
    if (!next) {
      error('Enter a valid HTTP or HTTPS URL, domain, IPv4 or IPv6 address.')
      return
    }
    error('')
    search('')
    set(next)
    save({ host: next, project, step: 0 })
  }
  function page(n) {
    save({ ...saved, step: n })
    search('')
  }
  const method = ['Method', 'method', (r) => <code className="tag">{r.method}</code>]
  const endpoint = [
    'Recorded endpoint',
    'name',
    (r) => (
      <span title={r.name} className="mono">
        {r.name}
      </span>
    ),
  ]
  const columns = [
    [
      ['Host', 'name', (r) => <b className="mono">{r.name}</b>],
      ['Match', 'type'],
    ],
    [method, endpoint, ['Report labels', (r) => r.labels.join(', ') || 'None']],
    [method, endpoint, ['Flag', 'flag', (r) => <Badge color="#f9ac53">{r.flag}</Badge>]],
    [
      ['Assessment ID', 'id'],
      ['Project', (r) => names[r.project]],
      ['Report source', 'source'],
    ],
  ][step]
  const open = (r) => (step === 3 ? go('/assessments/' + r.id) : inspect(r))
  const rows =
    results?.[step].filter((r) =>
      has([r.name, r.method, r.flag, r.labels, r.id, r.source, names[r.project], r.assessments], q)
    ) || []
  return (
    <div className="stack review">
      <Head title="Report Review" sub="Review a host across previously saved assessments.">
        <a className="btn" download="endpoint-review.json" href={sample}>
          <Download />
          Sample report
        </a>
        <Btn icon={Upload} onClick={() => go('/import')}>
          Import report
        </Btn>
      </Head>
      <Panel className="stack pad">
        <div className="bar">
          <h2>URL or IP address</h2>
          <span className="row accent">
            <HardDrive />
            Offline only
          </span>
        </div>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault()
            submit(value)
          }}
        >
          <div className="search">
            <Globe />
            <input
              type="search"
              aria-label="URL or IP address"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://atlas.example.com or 192.0.2.1"
              value={value}
              onChange={(e) => {
                set(e.target.value)
                error('')
              }}
            />
          </div>
          <Select
            label="Project"
            options={[['', 'All projects'], ...projects.map((p) => [p.id, p.name])]}
            value={project}
            onChange={(p) => {
              save({ ...saved, project: p, step: 0 })
              search('')
            }}
          />
          <Btn kind="primary" icon={ClipboardList} type="submit">
            Review records
          </Btn>
        </form>
        {problem && (
          <span className="danger" role="alert">
            {problem}
          </span>
        )}
        <small className="muted">
          Matches saved hosts and their subdomains. Paths and query parameters are ignored. No requests
          are sent to the address.
        </small>
      </Panel>
      {!host ? (
        <Panel title="Saved addresses" action={<small className="muted">Select a host to review</small>}>
          {suggestions.map((r) => (
            <button key={r.id} className="line" onClick={() => submit(r.host)}>
              <Globe />
              <span className="mono truncate">{r.host}</span>
              <small className="ml-auto muted">{names[r.project]}</small>
              <ChevronRight />
            </button>
          ))}
          {!suggestions.length && <Empty>Import a report or enter an address above.</Empty>}
        </Panel>
      ) : (
        <>
          <div className="bar">
            <h2 className="row">
              <Globe />
              {host}
            </h2>
            <Btn
              kind="ghost"
              onClick={() => {
                set('')
                error('')
                search('')
                save({ host: '', project, step: 0 })
              }}
            >
              Clear review
            </Btn>
          </div>
          {!results[3].length ? (
            <Panel>
              <Empty>
                No records for this host in the selected projects.
                <Btn onClick={() => go('/import')}>Import a report</Btn>
              </Empty>
            </Panel>
          ) : (
            <>
              <div className="reviewsteps panel">
                {steps.map(([name, I], i) => (
                  <button key={name} aria-pressed={i === step} onClick={() => page(i)}>
                    <small>0{i + 1}</small>
                    <I />
                    <span>{name}</span>
                    <b>{results[i].length}</b>
                  </button>
                ))}
              </div>
              <Panel
                title={steps[step][0]}
                action={<SearchBox value={q} onChange={search} placeholder="Filter records…" />}
              >
                {step === 2 && (
                  <p className="muted px-5 pb-4">
                    Flags come from report metadata. This view omits evidence text and secret values.
                  </p>
                )}
                {rows.length ? (
                  <Table
                    key={step + host + project}
                    id={'review' + step + host + project}
                    open={open}
                    rows={rows}
                    cols={[
                      ...columns,
                      ...(step === 3 ? [] : [['Snapshots', (r) => r.assessments.length]]),
                      [step === 3 ? 'Saved' : 'Last recorded', 'at', (r) => date(r.at)],
                      [
                        '',
                        null,
                        (r) => (
                          <Btn
                            kind="ghost"
                            icon={ChevronRight}
                            label={step === 3 ? 'Open assessment' : 'View sources'}
                            onClick={() => open(r)}
                          />
                        ),
                      ],
                    ]}
                  />
                ) : (
                  <Empty>
                    {q
                      ? 'No records match this filter.'
                      : step === 2
                        ? 'No explicit flags were recorded.'
                        : 'No saved endpoints for this host.'}
                  </Empty>
                )}
              </Panel>
              <div className="bar">
                <Btn disabled={!step} icon={ArrowLeft} onClick={() => page(step - 1)}>
                  Previous
                </Btn>
                {step < 3 ? (
                  <Btn onClick={() => page(step + 1)}>
                    {steps[step + 1][0]} <ArrowRight />
                  </Btn>
                ) : (
                  <Btn onClick={() => page(0)}>Back to hosts</Btn>
                )}
              </div>
            </>
          )}
        </>
      )}
      {detail && (
        <Modal title="Source assessments" drawer close={() => inspect(null)}>
          <pre>{detail.name}</pre>
          {detail.flag && <Badge color="#f9ac53">{detail.flag}</Badge>}
          {assessments
            .filter((a) => detail.assessments.includes(a.id))
            .map((a) => (
              <button
                className="line"
                key={a.id}
                onClick={() => go('/assessments/' + a.id + '?tab=Endpoints')}
              >
                <div>
                  <b>{a.id}</b>
                  <p className="muted">
                    {names[a.project]} · {a.source} · {date(a.at)}
                  </p>
                </div>
                <ChevronRight className="ml-auto" />
              </button>
            ))}
        </Modal>
      )}
    </div>
  )
}
