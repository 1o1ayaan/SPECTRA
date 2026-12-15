import { create } from 'zustand'
import { openDB } from 'idb'
import { toast } from 'sonner'
import { defaults } from '../nav'
import { event, removeRecords, blank } from './model'
import { demo } from './seed'
export const personal = localStorage.getItem('spectra.current') === 'personal'
export const lastPage = personal ? 'spectra.personal.last' : 'spectra.last'
const key = personal ? 'spectra.personal.prefs' : 'spectra.prefs'
const storage = openDB(personal ? 'spectra-personal' : 'spectra', 1, {
  upgrade(db) {
    db.createObjectStore('workspace')
    db.createObjectStore('files')
  },
})
export async function original(id) {
  return (await storage).get('files', id)
}
// Read and update inside one transaction so another tab cannot replace a newer snapshot.
async function transact(fn, options = {}, initial = false) {
  const tx = (await storage).transaction(['workspace', 'files'], 'readwrite')
  const meta = tx.objectStore('workspace'),
    blobs = tx.objectStore('files')
  try {
    const current = await meta.get('current')
    if (initial && current) {
      await tx.done
      return current
    }
    const db = fn(current)
    if (options.reset) blobs.clear()
    if (options.purge) {
      const kept = new Set(db.reports.map((r) => r.id))
      for (let old of current.reports) if (!kept.has(old.id)) blobs.delete(old.id)
    }
    for (let [id, file] of options.files || []) blobs.put(file, id)
    meta.put(db, 'current')
    await tx.done
    return db
  } catch (error) {
    try {
      tx.abort()
    } catch {}
    await tx.done.catch(() => {})
    throw error
  }
}
let chain = Promise.resolve()
export async function switchWorkspace() {
  await chain
  localStorage.setItem('spectra.current', personal ? 'demo' : 'personal')
  location.assign('/overview')
}
export function otherWorkspace() {
  const name = personal ? 'Demo Workspace' : 'Personal Workspace'
  try {
    return (
      JSON.parse(localStorage.getItem(personal ? 'spectra.prefs' : 'spectra.personal.prefs'))
        ?.workspace || name
    )
  } catch {
    return name
  }
}
function preferences() {
  try {
    return {
      ...defaults,
      workspace: personal ? 'Personal Workspace' : defaults.workspace,
      ...JSON.parse(localStorage.getItem(key)),
    }
  } catch {
    return defaults
  }
}
export const useStore = create((set, get) => ({
  pref: preferences(),
  modal: null,
  show: (type, r, extra) => set({ modal: type ? { type, r, extra } : null }),
  setPref: (patch) => {
    let pref = { ...get().pref, ...patch }
    try {
      localStorage.setItem(key, JSON.stringify(pref))
      set({ pref })
    } catch {
      toast.error('Preference storage is full')
    }
  },
  async init() {
    try {
      let db = await (await storage).get('workspace', 'current')
      if (!db) {
        const first = personal ? { db: blank(), files: [] } : await demo()
        db = await transact(() => first.db, first, true)
      }
      set({ db })
    } catch (e) {
      set({ error: e.message })
    }
  },
  commit(fn, log, options = {}) {
    const execute = async () => {
      const db = await transact((current) => {
        const next = fn(current)
        return log ? { ...next, logs: [...(Array.isArray(log) ? log : [log]), ...next.logs] } : next
      }, options)
      set({ db })
      if (options.message && get().pref.toast) toast.success(options.message)
      if (options.message && get().pref.sound) {
        try {
          const c = new AudioContext(),
            o = c.createOscillator(),
            g = c.createGain()
          g.gain.value = 0.03
          o.connect(g).connect(c.destination)
          o.start()
          o.stop(c.currentTime + 0.1)
          o.onended = () => c.close()
        } catch {}
      }
      return true
    }
    chain = chain.then(execute).catch((e) => {
      toast.error(
        e.name === 'QuotaExceededError'
          ? 'Storage full. Export a backup and free space.'
          : 'Save failed • ' + e.message
      )
      return false
    })
    return chain
  },
  log: (category, r, action) => get().commit((d) => d, event(category, r, action)),
  mark: (r) =>
    get().commit(
      (d) => ({
        ...d,
        marks: d.marks.includes(r.id) ? d.marks.filter((id) => id !== r.id) : [...d.marks, r.id],
      }),
      event('Bookmark', r, 'Bookmark changed')
    ),
  update: (kind, r, patch, action) =>
    get().commit(
      (d) => ({
        ...d,
        [kind]: d[kind].map((x) => (x.id === r.id ? { ...x, ...patch, updated: Date.now() } : x)),
      }),
      event('Record', r, action),
      { message: action }
    ),
  trash: (rs, mode = 'trash') => {
    const action = { trash: 'Moved to trash', restore: 'Record restored', purge: 'Permanently deleted' }[
      mode
    ]
    return get().commit(
      (d) =>
        removeRecords(
          d,
          rs.map((x) => x.id),
          mode
        ),
      rs.map((r) => event('Trash', r, action)),
      { message: action, purge: mode === 'purge' }
    )
  },
  status: (rs, status) =>
    get().commit(
      (d) => ({
        ...d,
        changes: {
          ...d.changes,
          ...Object.fromEntries(rs.map((f) => [f.id, { status, updated: Date.now() }])),
        },
      }),
      rs.map((r) => event('Finding', r, r.status + ' → ' + status)),
      { message: 'Status updated' }
    ),
}))
