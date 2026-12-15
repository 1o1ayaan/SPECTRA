import { switchWorkspace, otherWorkspace } from '../services/store'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  PanelLeft,
  ChevronDown,
  ChevronsUpDown,
  ChevronRight,
  Sun,
  Moon,
  Plus,
  Search,
  Menu as Bars,
  Settings,
  FolderPlus,
  Upload,
  Layers,
  Check,
} from 'lucide-react'
import { Menu, Btn } from './ui'
import { groups, pages } from '../nav'
import { useState, useEffect } from 'react'
export default function Shell({ pref, set, toggle, show, unread, detail, children }) {
  const go = useNavigate(),
    path = useLocation().pathname,
    [mobile, open] = useState(false),
    key = path.split('/')[1],
    page = pages.find((p) => p[0] === key)?.[1] || 'Overview'
  useEffect(() => {
    if (!mobile) return
    const close = (e) => {
      if (e.key === 'Escape') open(false)
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [mobile])
  useEffect(() => {
    open(false)
    document.title = page + ' · SPECTRA'
  }, [path, page])
  let avatar = (
    <span className="avatar">
      {pref.avatar ? (
        <img src={pref.avatar} alt="" />
      ) : (
        pref.name
          .trim()
          .split(/ +/)
          .map((x) => x[0])
          .join('')
          .slice(0, 2)
          .toUpperCase()
      )}
    </span>
  )
  let profile = [
    [otherWorkspace(), switchWorkspace, Layers],
    ['Profile', () => go('/settings'), Settings],
    ['Workspace settings', () => go('/settings?tab=Workspace'), Layers],
    ['Appearance', () => go('/settings?tab=Appearance'), Sun],
  ]
  return (
    <div className={'shell ' + (pref.small ? 'small ' : '') + (mobile ? 'mobile' : '')}>
      {mobile && <button className="scrim" aria-label="Close navigation" onClick={() => open(false)} />}
      <aside>
        <div className="brand">
          <img src="/mark.svg" width="32" alt="Spectra" />
          <b>SPECTRA</b>
          <Btn
            icon={PanelLeft}
            kind="ghost"
            label="Toggle sidebar"
            onClick={() => (mobile ? open(false) : set({ small: !pref.small }))}
          />
        </div>
        <nav>
          {Object.entries(groups).map(([name, links]) => (
            <div key={name} className="groupnav">
              <button
                className="groupbtn"
                aria-expanded={!pref.closed.includes(name)}
                onClick={() =>
                  set({
                    closed: pref.closed.includes(name)
                      ? pref.closed.filter((x) => x !== name)
                      : [...pref.closed, name],
                  })
                }
              >
                {name}
                <ChevronDown />
              </button>
              {links.map(([k, n, I]) => (
                <NavLink onClick={() => open(false)} key={k} to={'/' + k} title={n} aria-label={n}>
                  <I />
                  <span>{n}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <footer>
          <Menu items={profile}>
            <button className="identity">
              {avatar}
              <span className="truncate">
                {pref.name}
                <small className="block muted truncate">{pref.workspace}</small>
              </span>
              <ChevronsUpDown />
            </button>
          </Menu>
          <Btn
            kind="ghost"
            icon={document.documentElement.dataset.theme === 'light' ? Moon : Sun}
            label="Switch theme"
            onClick={toggle}
          />
        </footer>
      </aside>
      <div className="workspace">
        <header>
          <Btn kind="ghost mobilebtn" label="Navigation" icon={Bars} onClick={() => open(true)} />
          <Btn
            kind="ghost expand"
            label="Expand sidebar"
            icon={PanelLeft}
            onClick={() => set({ small: false })}
          />
          <div className="crumb">
            <Menu
              items={[
                [pref.workspace, () => go('/overview'), Check],
                [otherWorkspace(), switchWorkspace, Layers],
                ['Workspace settings', () => go('/settings?tab=Workspace'), Settings],
              ]}
            >
              <button className="row">
                <Layers />
                {pref.workspace}
                <ChevronDown />
              </button>
            </Menu>
            <ChevronRight />
          </div>
          <NavLink className="truncate" to={'/' + key}>
            {page}
          </NavLink>
          {detail && (
            <div className="crumb min-w-0">
              <ChevronRight />
              <span className="truncate">{detail}</span>
            </div>
          )}
          <div className="tools">
            <button className="quicksearch" aria-label="Search workspace" onClick={() => show('search')}>
              <Search />
              <span>Search workspace…</span>
              <kbd>Ctrl K</kbd>
            </button>
            <Menu
              items={[
                ['New project', () => show('project'), FolderPlus],
                ['Import report', () => go('/import'), Upload],
              ]}
            >
              <button className="btn icon" aria-label="Quick actions">
                <Plus />
              </button>
            </Menu>
            <Btn
              kind={'ghost ' + (unread ? 'unread' : '')}
              icon={Bell}
              label="Notifications"
              onClick={() => show('notifications')}
            />
            <Menu items={profile}>
              <button aria-label="Profile">{avatar}</button>
            </Menu>
          </div>
        </header>
        <main id="workspace">{children}</main>
      </div>
    </div>
  )
}
