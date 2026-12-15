import { useState, useRef, useEffect } from 'react'
import Markdown from 'react-markdown'
import { useW } from '../services/workspace'
import { uid, event, date, time } from '../services/model'
import { Btn, Empty } from './ui'
import { Plus, Trash2, Pencil } from 'lucide-react'
function Editor({ note, parent, done }) {
  const { commit } = useW(),
    [text, set] = useState(note.text),
    latest = useRef(note.text),
    timer = useRef()
  function flush() {
    clearTimeout(timer.current)
    let value = latest.current
    if (!value.trim() || (value === note.text && !note.at)) return
    const n = { ...note, text: value, at: Date.now() }
    return commit(
      (d) => ({ ...d, notes: [n, ...d.notes.filter((r) => r.id !== n.id)] }),
      event('Notes', parent, 'Notes updated')
    )
  }
  useEffect(
    () => () => {
      if (timer.current) flush()
    },
    []
  )
  return (
    <div className="stack panel pad">
      <textarea
        placeholder="Write a note in Markdown…"
        autoFocus
        value={text}
        onChange={(e) => {
          set(e.target.value)
          latest.current = e.target.value
          clearTimeout(timer.current)
          timer.current = setTimeout(() => {
            flush()
            timer.current = null
          }, 650)
        }}
      />
      <div className="bar">
        <small className="muted">Markdown · Autosaves locally</small>
        <Btn
          kind="primary"
          onClick={async () => {
            if (timer.current) await flush()
            timer.current = null
            done()
          }}
        >
          Done
        </Btn>
      </div>
    </div>
  )
}
export default function Notes({ parent }) {
  const { db, commit } = useW(),
    [edit, set] = useState(null),
    notes = db.notes.filter((n) => n.parent === parent.id)
  return (
    <div className="stack">
      <div className="bar">
        <h2>Analyst notes</h2>
        <Btn
          icon={Plus}
          disabled={!!edit}
          onClick={() => set({ parent: parent.id, id: uid('NOTE'), text: '' })}
        >
          Add note
        </Btn>
      </div>
      {edit && <Editor parent={parent} note={edit} done={() => set(null)} />}
      {notes
        .filter((n) => n.id !== edit?.id)
        .map((n) => (
          <div className="panel pad note" key={n.id}>
            <div className="bar">
              <small className="muted">
                {date(n.at)} · {time(n.at)}
              </small>
              <div className="row">
                <Btn
                  kind="ghost"
                  icon={Pencil}
                  label="Edit note"
                  disabled={!!edit}
                  onClick={() => set(n)}
                />
                <Btn
                  kind="ghost"
                  icon={Trash2}
                  label="Delete note"
                  onClick={() =>
                    commit(
                      (d) => ({ ...d, notes: d.notes.filter((x) => x.id !== n.id) }),
                      event('Notes', parent, 'Note deleted')
                    )
                  }
                />
              </div>
            </div>
            <Markdown skipHtml disallowedElements={['img', 'a']} unwrapDisallowed>
              {n.text}
            </Markdown>
          </div>
        ))}
      {!edit && !notes.length && <Empty>No notes yet</Empty>}
    </div>
  )
}
