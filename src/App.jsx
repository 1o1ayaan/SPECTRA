import { lazy, Suspense, useEffect, useState, useMemo, Component } from 'react'
import { Routes, Route, useLocation, useNavigate, Navigate } from 'react-router-dom'
import { MotionConfig, motion } from 'framer-motion'
import { Toaster } from 'sonner'
import Shell from './components/Shell'
import { Loading, Btn, Empty, Modal } from './components/ui'
import { Workspace } from './services/workspace'
import { useStore, lastPage } from './services/store'
import { derive } from './services/model'
import { pages } from './nav'
import './styles/product.css'
const modules = import.meta.glob('./pages/*.jsx')
const screens = Object.fromEntries(
  Object.entries(modules).map(([name, fn]) => [name.split('/').pop().split('.')[0], lazy(fn)])
)
const map = {
  overview: 'Overview',
  projects: 'Projects',
  assessments: 'History',
  review: 'Review',
  assets: 'Inventory',
  technologies: 'Inventory',
  subdomains: 'Inventory',
  endpoints: 'Inventory',
  graph: 'Graph',
  findings: 'Findings',
  reports: 'Reports',
  import: 'Import',
  compare: 'Compare',
  trash: 'Records',
  bookmarks: 'Records',
  activity: 'Records',
  settings: 'Settings',
}
const scroll = {}
class Boundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  render() {
    return this.state.error ? (
      <Empty>
        {this.state.error.message}
        <Btn onClick={() => location.reload()}>Reload</Btn>
      </Empty>
    ) : (
      this.props.children
    )
  }
}
function Screen({ name, kind }) {
  const C = screens[name],
    loc = useLocation()
  useEffect(() => {
    const el = document.getElementById('workspace'),
      k = loc.pathname + loc.search
    el.scrollTop = scroll[k] || 0
    const save = () => (scroll[k] = el.scrollTop)
    el.addEventListener('scroll', save)
    return () => el.removeEventListener('scroll', save)
  }, [loc])
  return C ? <C kind={kind} /> : <Empty />
}
export default function App() {
  const state = useStore(),
    { db, init, pref, setPref, show, modal, error } = state,
    go = useNavigate(),
    loc = useLocation()
  const [light, setLight] = useState(matchMedia('(prefers-color-scheme: light)').matches)
  const theme = pref.theme === 'System' ? (light ? 'light' : 'dark') : pref.theme.toLowerCase()
  const toggle = () => setPref({ theme: theme === 'dark' ? 'Light' : 'Dark' })
  const data = useMemo(() => (db ? derive(db) : {}), [db])
  useEffect(() => {
    init()
    const m = matchMedia('(prefers-color-scheme: light)'),
      change = () => setLight(m.matches)
    m.addEventListener('change', change)
    return () => m.removeEventListener('change', change)
  }, [])
  useEffect(() => {
    if (loc.pathname !== '/') localStorage.setItem(lastPage, loc.pathname + loc.search)
    show(null)
  }, [loc])
  useEffect(() => {
    function handle(e) {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return
      const fn = {
        k: () => show('search'),
        b: () => setPref({ small: !pref.small }),
        p: () => show('project'),
        d: toggle,
        i: () => go('/import'),
        h: () => go('/assessments'),
        ',': () => go('/settings'),
      }[e.key.toLowerCase()]
      if (fn) {
        e.preventDefault()
        fn()
      }
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  })
  const root = document.documentElement
  Object.assign(root.dataset, { theme, density: pref.density, reduce: !!pref.reduce })
  root.style.fontSize = pref.size + 'px'
  root.style.setProperty('--highlight', pref.accent)
  root.style.setProperty(
    '--accent',
    theme === 'light' ? 'color-mix(in srgb,' + pref.accent + ',black 50%)' : pref.accent
  )
  if (error)
    return (
      <Empty>
        Unable to load local data • {error}
        <Btn onClick={() => location.reload()}>Retry</Btn>
      </Empty>
    )
  if (!db) return <Loading />
  let detail = data.records.find((r) => r.id === loc.pathname.split('/')[2])?.name,
    Dialogs = screens.Dialogs
  return (
    <MotionConfig reducedMotion={pref.reduce ? 'always' : 'user'}>
      <Workspace.Provider value={{ ...state, ...data, go, toggle, theme }}>
        <Shell
          {...{ pref, set: setPref, toggle, show, detail }}
          unread={pref.notify && db.logs[0]?.at > (pref.read || 0)}
        >
          <Boundary key={loc.pathname}>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{
                duration:
                  pref.reduce || matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.18,
              }}
            >
              <Suspense fallback={<Loading />}>
                <Routes>
                  <Route
                    path="/"
                    element={
                      <Navigate
                        replace
                        to={
                          pref.home === 'last'
                            ? localStorage.getItem(lastPage) || '/overview'
                            : '/' + pref.home
                        }
                      />
                    }
                  />
                  {pages.map(([kind]) => (
                    <Route
                      key={kind}
                      path={'/' + kind}
                      element={<Screen key={loc.search} name={map[kind]} kind={kind} />}
                    />
                  ))}
                  {['projects', 'assessments'].map((k) => (
                    <Route
                      key={k}
                      path={'/' + k + '/:id'}
                      element={<Screen name="Details" kind={k} />}
                    />
                  ))}
                  <Route path="*" element={<Navigate replace to="/overview" />} />
                </Routes>
              </Suspense>
            </motion.div>
          </Boundary>
        </Shell>
        {modal && Dialogs && (
          <Suspense fallback={<Loading />}>
            <Dialogs key={modal.type + (modal.r?.id || '')} />
          </Suspense>
        )}
        <Toaster theme={theme} position="bottom-right" closeButton />
      </Workspace.Provider>
    </MotionConfig>
  )
}
