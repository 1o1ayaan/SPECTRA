import { useState, useRef, lazy, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CloudUpload, Plus, X, FileText, ArrowRight, Save } from 'lucide-react'
import { toast } from 'sonner'
import { useW } from '../services/workspace'
import { uid, sources, size, event } from '../services/model'
import { inspect, normalize } from '../services/import'
import { Head, Panel, Btn, Select, Details, Badge } from '../components/ui'
const Viewer = lazy(() => import('../components/Viewer'))
const steps = ['Select files', 'Preview', 'Project', 'Assessment', 'Review', 'Save locally']
export default function Import() {
  const { projects, show, commit, go, names, pref, db } = useW(),
    [params] = useSearchParams(),
    input = useRef()
  const [files, set] = useState([]),
    [step, next] = useState(0),
    [over, hover] = useState(false),
    [busy, progress] = useState(''),
    [selected, select] = useState(''),
    [project, choose] = useState(params.get('project') || pref.project),
    [name, rename] = useState(''),
    [description, describe] = useState(''),
    [source, pick] = useState('Other')
  const snapshot = useMemo(() => normalize(files), [files])
  const current = files.find((f) => f.id === selected) || files[0],
    total = files.reduce((s, f) => s + f.size, 0)
  async function add(list) {
    if (busy) return
    const all = [...files]
    for (const [i, file] of Array.from(list).entries()) {
      progress('Checking ' + (i + 1) + ' of ' + list.length)
      try {
        const r = await inspect(file)
        if (all.some((f) => f.hash === r.hash)) throw Error('Already selected')
        r.duplicate = db.reports.some((x) => x.hash === r.hash)
        all.push(r)
      } catch (e) {
        toast.error(file.name + ' • ' + e.message)
      }
    }
    set(all)
    if (!name && all.length) rename(all[0].name.replace(/\.[^.]+$/, ''))
    progress('')
    input.current.value = ''
  }
  async function save() {
    progress('Saving files…')
    const at = Date.now(),
      id = uid('ASM'),
      a = {
        id,
        name: name.trim(),
        description,
        source,
        project,
        at,
        size: total,
        status: 'Completed',
        ...snapshot,
      }
    const reports = files.map(({ name, type, id: rid, hash, size }) => ({
      id: rid,
      name,
      type,
      hash,
      size,
      source,
      project,
      assessment: id,
      at,
      description,
      tags: '',
      folder: 'Source reports',
    }))
    const ok = await commit(
      (d) => ({
        ...d,
        projects: d.projects.map((p) => (p.id === project ? { ...p, updated: at } : p)),
        assessments: [a, ...d.assessments],
        reports: [...reports, ...d.reports],
      }),
      [
        event('Assessment', a, 'Assessment saved'),
        ...reports.map((r) => event('Report', r, 'Report imported')),
      ],
      { files: files.map((f) => [f.id, f.file]), message: 'Assessment saved locally' }
    )
    progress('')
    if (ok) go('/assessments/' + id)
  }
  return (
    <div className="stack wizard">
      <Head title="Import Center" sub="Local files only · Originals stay in this browser" />
      <div className="steps">
        {steps.map((s, i) => (
          <span key={s} className={i <= step ? 'accent' : ''}>
            <b>{i + 1}</b>
            {s}
          </span>
        ))}
      </div>
      {step === 0 && (
        <>
          <input
            hidden
            ref={input}
            type="file"
            multiple
            accept=".json,.jsonl,.txt,.csv,.pdf,.jpg,.jpeg,.png"
            onChange={(e) => add(e.target.files)}
          />
          <button
            className={'dropzone ' + (over ? 'over' : '')}
            onDragOver={(e) => {
              e.preventDefault()
              hover(true)
            }}
            onDragLeave={() => hover(false)}
            onDrop={(e) => {
              e.preventDefault()
              hover(false)
              add(e.dataTransfer.files)
            }}
            onClick={() => input.current.click()}
          >
            <CloudUpload />
            <h2>Drop report files here</h2>
            <span className="muted">JSON, JSONL, CSV, TXT, PDF, PNG or JPG</span>
            <span className="btn">Browse files</span>
          </button>
          {!!files.length && (
            <Panel title={files.length + ' selected · ' + size(total)}>
              {files.map((f) => (
                <div key={f.id} className="line">
                  <FileText />
                  <span className="truncate">{f.name}</span>
                  {f.duplicate && <Badge color="var(--secondary)">Previously imported</Badge>}
                  <span className="ml-auto shrink-0 muted">{size(f.size)}</span>
                  <Btn
                    icon={X}
                    label="Remove file"
                    kind="ghost"
                    onClick={() => set(files.filter((x) => x !== f))}
                  />
                </div>
              ))}
            </Panel>
          )}
        </>
      )}
      {step === 1 && (
        <>
          <div className="row">
            <Select
              label="Preview file"
              value={current.id}
              onChange={select}
              options={files.map((f) => [f.id, f.name])}
            />
          </div>
          <Viewer file={current.file} report={current} key={current.id} />
        </>
      )}
      {step === 2 && (
        <Panel className="pad stack">
          <h2>Associated project</h2>
          <div className="row">
            <Select
              label="Associated project"
              value={project}
              onChange={choose}
              options={[
                ['', 'Select project'],
                ...projects.filter((p) => !p.archived).map((p) => [p.id, p.name]),
              ]}
            />
            <Btn icon={Plus} onClick={() => show('project')}>
              New project
            </Btn>
          </div>
        </Panel>
      )}
      {step === 3 && (
        <Panel className="pad stack">
          <label>
            Assessment name
            <input value={name} maxLength={150} onChange={(e) => rename(e.target.value)} />
          </label>
          <label>
            Report source
            <Select label="Report source" value={source} options={sources} onChange={pick} />
          </label>
          <label>
            Description
            <textarea value={description} onChange={(e) => describe(e.target.value)} />
          </label>
        </Panel>
      )}
      {step >= 4 && (
        <Panel className="pad stack">
          <h2>{step === 4 ? 'Review import' : 'Save a new snapshot'}</h2>
          <Details
            items={{
              Assessment: name,
              Project: names[project],
              Source: source,
              Files: files.map((f) => f.name).join(', '),
              Size: size(total),
              Assets: snapshot.assets.length,
              Findings: snapshot.findings.length,
            }}
          />
          <p className="muted">
            Original files are retained in full. Only recognized records appear in inventory and
            findings.
          </p>
          {files.some((f) => f.duplicate) && (
            <p>Previously imported files will be saved as independent copies.</p>
          )}
        </Panel>
      )}
      <div className="bar">
        <Btn disabled={!step || !!busy} onClick={() => next(step - 1)}>
          Back
        </Btn>
        {busy && (
          <div className="row">
            <progress />
            {busy}
          </div>
        )}
        <Btn
          kind="primary"
          icon={step === 5 ? Save : ArrowRight}
          disabled={
            !!busy ||
            !files.length ||
            (step >= 2 && !projects.some((p) => p.id === project && !p.archived)) ||
            (step >= 3 && !name.trim())
          }
          onClick={() => (step === 5 ? save() : next(step + 1))}
        >
          {step === 5 ? 'Save assessment' : 'Continue'}
        </Btn>
      </div>
    </div>
  )
}
