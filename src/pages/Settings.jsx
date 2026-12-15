import { lastPage, personal } from '../services/store'
import { useState, useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { Head, Tabs, Panel, Select, Btn, Modal, Details } from '../components/ui'
import { useW, useTab } from '../services/workspace'
import { pages, shortcuts, defaults } from '../nav'
import { size, blank } from '../services/model'
import { demo } from '../services/seed'
import { backup, restore, dataURL } from '../services/backup'
const tabs = [
  'Profile',
  'Appearance',
  'Workspace',
  'Data management',
  'Notifications',
  'Keyboard shortcuts',
  'About',
]
export default function Settings() {
  const { db, pref, setPref, commit, projects, go } = useW(),
    [tab, set] = useTab(tabs),
    [usage, read] = useState(),
    [request, ask] = useState(null),
    input = useRef()
  useEffect(() => {
    navigator.storage?.estimate().then(read)
  }, [db])
  async function replace() {
    try {
      let { db, files, pref } = request.file
        ? await restore(request.file)
        : request.clear
          ? { db: blank(), files: [] }
          : await demo()
      if (await commit(() => db, null, { files, reset: true, message: 'Workspace updated' })) {
        localStorage.removeItem(lastPage)
        setPref({
          ...defaults,
          workspace: personal ? 'Personal Workspace' : defaults.workspace,
          small: false,
          filters: {},
          recent: [],
          reduce: false,
          read: 0,
          ...pref,
        })
        ask(null)
        go('/overview')
        location.reload()
      }
    } catch {
      toast.error('Invalid workspace backup. No changes made.')
      ask(null)
    }
  }
  const field = (k, label, opts) => (
    <div className="bar setting">
      <span>{label}</span>
      {opts ? (
        <Select
          label={label}
          options={opts}
          value={pref[k]}
          onChange={(v) => setPref({ [k]: k === 'size' ? +v : v })}
        />
      ) : (
        <input
          aria-label={label}
          type="checkbox"
          checked={!!pref[k]}
          onChange={(e) => setPref({ [k]: e.target.checked })}
        />
      )}
    </div>
  )
  const text = (k, label) => (
    <label>
      {label}
      <input
        value={pref[k]}
        maxLength={42}
        onChange={(e) => setPref({ [k]: e.target.value })}
        onBlur={() => {
          if (!pref[k].trim()) setPref({ [k]: defaults[k] })
        }}
      />
    </label>
  )
  return (
    <div className="stack">
      <Head title="Settings" />
      <Tabs items={tabs} value={tab} onChange={set} />
      <Panel className="pad stack settings">
        <h2>{tab}</h2>
        {tab === 'Profile' && (
          <>
            {text('name', 'Display name')}
            <label>
              Avatar · PNG, JPG or WebP
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={async (e) => {
                  let file = e.target.files[0]
                  if (!file) return
                  if (
                    file.size > 1048576 ||
                    !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)
                  )
                    return toast.error('Choose an image up to 1 MB')
                  setPref({ avatar: await dataURL(file) })
                }}
              />
            </label>
            {pref.avatar && <Btn onClick={() => setPref({ avatar: '' })}>Remove avatar</Btn>}
            <p className="muted">Local profile · {pref.workspace}</p>
          </>
        )}
        {tab === 'Appearance' && (
          <>
            {field('theme', 'Theme', ['Dark', 'Light', 'System'])}
            {field('accent', 'Accent color', [
              ['#3ddc97', 'Mint'],
              ['#60a5fa', 'Sky'],
              ['#fbbf24', 'Amber'],
              ['#c4a4ff', 'Lilac'],
            ])}
            {field('density', 'Interface density', ['Comfortable', 'Compact'])}
            {field('size', 'Font size', [
              [13, '13 px'],
              [14, '14 px'],
              [15, '15 px'],
              [16, '16 px'],
            ])}
            {field('reduce', 'Reduce motion')}
          </>
        )}
        {tab === 'Workspace' && (
          <>
            {text('workspace', 'Workspace name')}
            {field('project', 'Default project', [
              ['', 'None'],
              ...projects.filter((p) => !p.archived).map((p) => [p.id, p.name]),
            ])}
            {field('home', 'Opening page', [['last', 'Last visited'], ...pages.map(([v, n]) => [v, n])])}
            {field('small', 'Collapse sidebar')}
            <Btn onClick={() => setPref({ closed: [], small: false })}>Expand all groups</Btn>
          </>
        )}
        {tab === 'Data management' && (
          <>
            <p className="muted">
              {usage
                ? size(usage.usage) + ' used of ' + size(usage.quota) + ' browser storage'
                : 'Checking storage…'}
            </p>
            <div className="row">
              <Btn onClick={() => backup(db, pref).catch(() => toast.error('Could not export backup'))}>
                Export workspace
              </Btn>
              <input
                ref={input}
                hidden
                type="file"
                accept=".json"
                onChange={(e) => {
                  const file = e.target.files[0]
                  if (file) ask({ title: 'Import backup', file })
                  e.target.value = ''
                }}
              />
              <Btn onClick={() => input.current.click()}>Import backup</Btn>
              <Btn onClick={() => ask({ title: 'Restore demonstration data' })}>
                Restore demonstration data
              </Btn>
              <Btn kind="danger" onClick={() => ask({ title: 'Clear local data', clear: true })}>
                Clear local data
              </Btn>
            </div>
          </>
        )}
        {tab === 'Notifications' && (
          <>
            {field('notify', 'Activity notifications')}
            {field('sound', 'Sound on save')}
            {field('toast', 'Save confirmations')}
          </>
        )}
        {tab === 'Keyboard shortcuts' &&
          Object.entries(shortcuts).map(([k, label]) => (
            <div key={k} className="bar">
              {label}
              <kbd>Ctrl + {k.toUpperCase()}</kbd>
            </div>
          ))}
        {tab === 'About' && (
          <>
            <div className="row">
              <img src="/mark.svg" width="32" alt="" />
              <h2>SPECTRA</h2>
            </div>
            <p>Security Assessment Workspace</p>
            <Details
              items={{
                Version: '1.0.0',
                Interface: 'React JSX · Vite · Tailwind CSS · Radix UI',
                Visualizations: 'React Flow · Recharts',
                Storage: 'IndexedDB · LocalStorage',
                Mode: 'Local frontend · No external connections',
              }}
            />
          </>
        )}
      </Panel>
      {request && (
        <Modal title={request.title} close={() => ask(null)}>
          <p>
            This replaces all local records, files and preferences in this browser. Export a backup first
            to keep a copy.
          </p>
          <div className="row">
            <Btn onClick={() => ask(null)}>Cancel</Btn>
            <Btn kind="danger" onClick={replace}>
              Confirm replacement
            </Btn>
          </div>
        </Modal>
      )}
    </div>
  )
}
