import { useState } from 'react'
import { Download, Save, Bookmark } from 'lucide-react'
import { Head, Panel, Btn, Mark, Menu, Modal } from '../components/ui'
import Table from '../components/Table'
import { Filters, useRows } from '../components/Filters'
import { useW } from '../services/workspace'
import { exportData } from '../services/export'
import { date, unique } from '../services/model'
export default function Inventory({ kind, project, assessment }) {
  const w = useW(),
    { db, show, mark, names, pref, setPref } = w,
    rows = w[kind],
    state = useRows(kind, rows, project, assessment)
  const [saving, save] = useState(false),
    [name, set] = useState(''),
    saved = pref.filters?.[kind] || []
  const title = {
    assets: 'Asset Inventory',
    technologies: 'Technologies',
    endpoints: 'Endpoints',
    subdomains: 'Subdomains',
  }[kind]
  const tech = kind === 'technologies',
    urls = kind === 'endpoints',
    id = kind + project + assessment
  function asset(r) {
    return tech || urls ? w.assets.find((a) => a.id === r.id.slice(0, r.id.lastIndexOf('-'))) : r
  }
  const cols = [
    [
      urls ? 'Recorded URL' : tech ? 'Technology' : 'Asset',
      'name',
      (r) => <b className="mono">{r.name}</b>,
    ],
    ...(tech
      ? [
          ['Category', 'category'],
          ['Version', 'version'],
          ['Associated asset', 'asset'],
        ]
      : urls
        ? [
            ['Method', 'method'],
            ['Status', 'status'],
            ['Content type', 'content'],
            ['Notes', 'notes'],
          ]
        : [
            ['Type', 'type'],
            ['Technologies', (r) => r.tech.map((x) => x.name).join(', ')],
            [
              'Findings',
              (r) =>
                w.all.assessments
                  .find((a) => a.id === r.assessment)
                  .findings.filter((f) => f.asset === r.name).length,
            ],
          ]),
    ['Project', (r) => names[r.project]],
    [
      'Assessment',
      'assessment',
      (r) => (
        <button className="link" onClick={() => w.go('/assessments/' + r.assessment)}>
          {r.assessment}
        </button>
      ),
    ],
    ['Source', 'source'],
    [tech ? 'First recorded' : 'Recorded', tech ? 'first' : 'at', (r) => date(tech ? r.first : r.at)],
    [
      'Actions',
      null,
      (r) => <Mark active={db.marks.includes(asset(r).id)} run={() => mark(asset(r))} />,
    ],
  ]
  return (
    <div className="stack">
      {!project && !assessment && (
        <Head title={title} sub={state.matches.length + ' saved records'}>
          <Btn icon={Download} onClick={() => exportData(title, state.matches)}>
            Export
          </Btn>
        </Head>
      )}
      <Filters
        state={state}
        placeholder={'Search ' + kind + '…'}
        fields={[
          'project',
          'source',
          'range',
          tech
            ? ['category', 'categories', unique(rows.map((r) => r.category))]
            : urls
              ? ['method', 'methods', unique(rows.map((r) => r.method))]
              : ['type', 'types', unique(rows.map((r) => r.type))],
        ]}
      >
        <Btn icon={Save} onClick={() => save(true)}>
          Save filter
        </Btn>
        {!!saved.length && (
          <Menu
            items={saved.flatMap((s) => [
              [s.name, () => state.set(s.f)],
              [
                'Remove ' + s.name,
                () => setPref({ filters: { ...pref.filters, [kind]: saved.filter((x) => x !== s) } }),
              ],
            ])}
          >
            <button className="btn">
              <Bookmark />
              Saved filters
            </button>
          </Menu>
        )}
      </Filters>
      <Panel>
        <Table id={id} rows={state.matches} custom cols={cols} open={(r) => show('asset', asset(r))} />
      </Panel>
      {saving && (
        <Modal title="Save filter" close={() => save(false)}>
          <label>
            Filter name
            <input value={name} onChange={(e) => set(e.target.value)} />
          </label>
          <Btn
            kind="primary"
            disabled={!name.trim()}
            onClick={() => {
              setPref({
                filters: {
                  ...pref.filters,
                  [kind]: [...saved.filter((s) => s.name !== name), { name, f: state.f }],
                },
              })
              save(false)
              set('')
            }}
          >
            Save
          </Btn>
        </Modal>
      )}
    </div>
  )
}
