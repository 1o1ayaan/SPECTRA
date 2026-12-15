import { useState, useRef, useEffect } from 'react'
import { useW } from '../services/workspace'
import { Modal, SearchBox, Empty } from '../components/ui'
import { pages } from '../nav'
import { has } from '../services/model'
import { openRecord } from './Records'
export default function Palette({ close }) {
  const w = useW(),
    { db, pref, go, records, setPref, show, toggle } = w
  const [q, set] = useState(''),
    [current, pick] = useState(0),
    ref = useRef()
  const recent = pref.recent || []
  const all = [
    ...[
      'New project',
      'Import report',
      'Toggle sidebar',
      'Switch theme',
      'Open history',
      'Settings',
    ].map((name, i) => ({
      id: 'action' + i,
      name,
      kind: 'Action',
      run: [
        () => show('project'),
        () => go('/import'),
        () => setPref({ small: !pref.small }),
        toggle,
        () => go('/assessments'),
        () => go('/settings'),
      ][i],
    })),
    ...pages.map(([id, name]) => ({ id, name, kind: 'Page', run: () => go('/' + id) })),
    ...records,
    ...db.notes.flatMap((n) => {
      const r = records.find((x) => x.id === n.parent)
      return r
        ? [
            {
              id: n.id,
              name: n.text,
              kind: 'Note',
              run: () =>
                ['projects', 'assessments'].includes(r.kind)
                  ? go('/' + r.kind + '/' + r.id + '?tab=Notes')
                  : openRecord(r, w),
            },
          ]
        : []
    }),
  ]
  const results = all
    .filter((x) => has([x.name, x.id, x.kind], q))
    .sort((a, b) =>
      q
        ? 0
        : recent.indexOf(b.id) < 0
          ? recent.includes(a.id)
            ? -1
            : 0
          : recent.includes(a.id)
            ? recent.indexOf(a.id) - recent.indexOf(b.id)
            : 1
    )
    .slice(0, 60)
  function open(r) {
    if (!r) return
    setPref({ recent: [r.id, ...recent.filter((x) => x !== r.id)].slice(0, 8) })
    close()
    if (r.run) r.run()
    else openRecord(r, w)
  }
  function key(e) {
    if (e.key === 'Enter') open(results[current])
    if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault()
      pick((current + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % (results.length || 1))
    }
  }
  useEffect(() => {
    ref.current?.children[current]?.scrollIntoView({ block: 'nearest' })
  }, [current])
  return (
    <Modal title="Search workspace" close={close}>
      <SearchBox
        autoFocus
        value={q}
        placeholder="Search pages, records or notes…"
        onChange={(v) => {
          set(v)
          pick(0)
        }}
        onKeyDown={key}
      />
      <div className="results" ref={ref}>
        {results.map((r, i) => {
          const start = r.name.toLowerCase().indexOf(q.toLowerCase())
          return (
            <button
              key={r.id}
              className={'line ' + (i === current ? 'active' : '')}
              onClick={() => open(r)}
            >
              <span className="truncate">
                {start < 0 ? (
                  r.name
                ) : (
                  <>
                    {r.name.slice(0, start)}
                    <mark>{r.name.slice(start, start + q.length)}</mark>
                    {r.name.slice(start + q.length)}
                  </>
                )}
              </span>
              <small className="ml-auto muted">{!q && recent.includes(r.id) ? 'Recent' : r.kind}</small>
            </button>
          )
        })}
        {!results.length && <Empty />}
      </div>
    </Modal>
  )
}
