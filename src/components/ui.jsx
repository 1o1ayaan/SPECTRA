import * as Dialog from '@radix-ui/react-dialog'
import * as Drop from '@radix-ui/react-dropdown-menu'
import { X, ChevronDown, Search, Ellipsis, Inbox, Star, Bookmark } from 'lucide-react'
import { motion } from 'framer-motion'
import { useId } from 'react'
export function Btn({ icon: I, children, label, kind = '', ...props }) {
  return (
    <button
      type="button"
      className={'btn ' + kind + (!children ? ' icon' : '')}
      title={label}
      aria-label={label}
      {...props}
    >
      {I && <I />}
      {children}
    </button>
  )
}
export function Menu({ items, children, label = 'Actions' }) {
  return (
    <Drop.Root>
      <Drop.Trigger asChild>
        {children || (
          <button className="btn ghost icon" title={label} aria-label={label}>
            <Ellipsis />
          </button>
        )}
      </Drop.Trigger>
      <Drop.Portal>
        <Drop.Content
          onClick={(e) => e.stopPropagation()}
          className="menu"
          align="end"
          sideOffset={6}
          collisionPadding={10}
        >
          {items.filter(Boolean).map(([name, run, I, danger], i) => (
            <Drop.Item key={i} className={danger ? 'danger' : ''} onSelect={() => setTimeout(run, 0)}>
              {I && <I />}
              {name}
            </Drop.Item>
          ))}
        </Drop.Content>
      </Drop.Portal>
    </Drop.Root>
  )
}
export function Modal({ title, children, close, drawer = false, wide = false, full = false }) {
  return (
    <Dialog.Root open onOpenChange={(v) => !v && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="shade" />
        <Dialog.Content
          aria-describedby={undefined}
          className={'modal ' + (drawer ? 'drawer ' : wide ? 'wide ' : '') + (full ? 'full' : '')}
        >
          <div className="bar modalhead">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className="btn ghost icon" aria-label="Close">
              <X />
            </Dialog.Close>
          </div>
          <div className="modalbody stack">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
export function Select({ label, value, onChange, options, icon: I }) {
  return (
    <div className="select">
      {I && <I />}
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => {
          let [v, n] = Array.isArray(o) ? o : [o, o]
          return (
            <option key={v} value={v}>
              {n}
            </option>
          )
        })}
      </select>
      <ChevronDown />
    </div>
  )
}
export function SearchBox({ value, onChange, placeholder = 'Search…', ...props }) {
  return (
    <div className="search">
      <Search />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...props}
      />
    </div>
  )
}
export function Head({ title, sub, children }) {
  return (
    <div className="bar head">
      <div className="min-w-0">
        <h1>{title}</h1>
        {sub && <div className="muted mt-1">{sub}</div>}
      </div>
      <div className="row">{children}</div>
    </div>
  )
}
export function Panel({ title, action, children, className = '' }) {
  return (
    <section className={'panel ' + className}>
      {title && (
        <div className="bar panelhead">
          <h2>{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
export function Tabs({ items, value, onChange }) {
  let id = useId()
  return (
    <div className="tabs">
      {items.map((n) => (
        <button key={n} aria-pressed={value === n} onClick={() => onChange(n)}>
          {n}
          {n === value && <motion.i layoutId={id} transition={{ duration: 0.16 }} />}
        </button>
      ))}
    </div>
  )
}
export function Modes({ value, onChange, items }) {
  return (
    <div className="modes">
      {items.map(([v, I]) => (
        <Btn key={v} icon={I} label={v} aria-pressed={v === value} onClick={() => onChange(v)} />
      ))}
    </div>
  )
}
export function Empty({ children = 'No matching records' }) {
  return (
    <div className="empty">
      <Inbox size={26} />
      {children}
    </div>
  )
}
export function Loading() {
  return (
    <div className="stack" role="status" aria-label="Loading">
      {[1, 2, 3].map((n) => (
        <div key={n} className="skeleton" />
      ))}
    </div>
  )
}
export function Badge({ children, color }) {
  return (
    <span
      className="badge"
      style={{
        '--c':
          color ||
          (['Resolved', 'Saved', 'Active', 'Completed'].includes(children)
            ? 'var(--accent)'
            : 'var(--secondary)'),
      }}
    >
      <i />
      {children}
    </span>
  )
}
export function Mark({ active, run, star }) {
  return (
    <Btn
      label={(active ? 'Remove ' : 'Add ') + (star ? 'favorite' : 'bookmark')}
      icon={star ? Star : Bookmark}
      kind={'ghost ' + (active ? 'marked' : '')}
      onClick={run}
    />
  )
}
export function Details({ items }) {
  return (
    <dl>
      {Object.entries(items).map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v ?? 'None'}</dd>
        </div>
      ))}
    </dl>
  )
}
