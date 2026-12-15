import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  LayoutGrid,
  List,
  Plus,
  Cloud,
  Orbit,
  Hexagon,
  Triangle,
  HeartPulse,
  Boxes,
  Smartphone,
  Database,
  Folder,
  ArrowUpRight,
} from 'lucide-react'
import {
  Btn,
  Head,
  Panel,
  Select,
  Menu,
  Mark,
  Modal,
  SearchBox,
  Modes,
  Badge,
  Empty,
} from '../components/ui'
import { has, uid, event, date, day } from '../services/model'
import { useW, useFilter } from '../services/workspace'
import Table from '../components/Table'
const icons = [Cloud, Orbit, Hexagon, Triangle, HeartPulse, Boxes, Smartphone, Database, Folder]
export function ProjectForm({ r, close }) {
  let { commit } = useW()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: r || { name: '', tags: '', description: '' },
    resolver: zodResolver(
      z.object({
        name: z.string().trim().min(1, 'Enter a project name').max(80),
        description: z.string().max(2000),
        tags: z.string().max(200),
      })
    ),
  })
  const save = handleSubmit(async (data) => {
    const p = { id: uid('PRJ'), at: Date.now(), ...r, ...data, updated: Date.now() }
    if (
      await commit(
        (d) => ({
          ...d,
          projects: r ? d.projects.map((x) => (x.id === p.id ? p : x)) : [p, ...d.projects],
        }),
        event('Project', p, r ? 'Project updated' : 'Project created'),
        { message: r ? 'Project updated' : 'Project created' }
      )
    )
      close()
  })
  return (
    <form onSubmit={save} className="stack">
      {[
        ['name', 'Project name'],
        ['description', 'Description'],
        ['tags', 'Tags, separated by commas'],
      ].map(([key, label]) => (
        <label key={key}>
          {label}
          {key === 'description' ? <textarea {...register(key)} /> : <input {...register(key)} />}
          <span className="danger">{errors[key]?.message}</span>
        </label>
      ))}
      <div className="row justify-end">
        <Btn onClick={close}>Cancel</Btn>
        <Btn type="submit" kind="primary" disabled={isSubmitting}>
          {r ? 'Save changes' : 'Create project'}
        </Btn>
      </div>
    </form>
  )
}
export function ProjectMenu({ r }) {
  let { commit, show, update, go, trash } = useW()
  function duplicate() {
    const p = {
      ...r,
      name: r.name + ' (copy)',
      id: uid('PRJ'),
      at: Date.now(),
      updated: Date.now(),
      archived: false,
    }
    commit((d) => ({ ...d, projects: [p, ...d.projects] }), event('Project', p, 'Project duplicated'), {
      message: 'Project details copied',
    })
  }
  return (
    <Menu
      items={[
        ['Open project', () => go('/projects/' + r.id)],
        ['Edit or rename', () => show('project', r)],
        ['Duplicate project details', duplicate],
        [
          r.archived ? 'Restore' : 'Archive',
          () =>
            update(
              'projects',
              r,
              { archived: !r.archived },
              r.archived ? 'Project restored' : 'Project archived'
            ),
        ],
        ['Move to trash', () => trash([r]), null, true],
      ]}
    />
  )
}
export default function Projects() {
  const { db, go, show, mark, projects, assessments } = useW(),
    [params] = useSearchParams(),
    [filters, set] = useFilter('projects' + params),
    {
      q = '',
      status = params.get('range') ? 'All' : 'Active',
      sort = 'Last updated',
      mode = 'Grid',
    } = filters
  const open = (p) => go('/projects/' + p.id)
  const rows = projects
    .filter(
      (p) =>
        has([p.name, p.tags, p.description], q) &&
        (!params.get('range') ||
          p.at >= Date.now() - day * Number(params.get('range')) ||
          assessments.some(
            (a) => a.project === p.id && a.at >= Date.now() - day * Number(params.get('range'))
          )) &&
        (status === 'All' ||
          (status === 'Favorites'
            ? db.marks.includes(p.id)
            : !!p.archived === (status === 'Archived'))) &&
        (!params.get('project') || params.get('project') === p.id)
    )
    .map((p) => {
      const a = assessments.filter((a) => a.project === p.id)
      return {
        ...p,
        count: a.length,
        assets: a.flatMap((r) => r.assets).length,
        findings: a.flatMap((r) => r.findings).length,
      }
    })
    .sort((a, b) =>
      sort === 'Name'
        ? a.name.localeCompare(b.name)
        : sort === 'Created'
          ? b.at - a.at
          : b.updated - a.updated
    )
  const buttons = (r) => (
    <div className="row gap-0">
      <Mark star active={db.marks.includes(r.id)} run={() => mark(r)} />
      <ProjectMenu r={projects.find((p) => p.id === r.id)} />
    </div>
  )
  return (
    <div className="stack">
      <Head title="Projects">
        <Btn kind="primary" icon={Plus} onClick={() => show('project')}>
          New project
        </Btn>
      </Head>
      <div className="row">
        <SearchBox placeholder="Search projects…" value={q} onChange={(v) => set('q', v)} />
        <Select
          label="Project status"
          value={status}
          onChange={(v) => set('status', v)}
          options={['Active', 'All', 'Favorites', 'Archived']}
        />
        <Select
          label="Sort by"
          value={sort}
          onChange={(v) => set('sort', v)}
          options={['Last updated', 'Created', 'Name']}
        />
        {params.get('range') && <Btn onClick={() => go('/projects')}>Clear overview filter</Btn>}
        <Modes
          value={mode}
          onChange={(v) => set('mode', v)}
          items={[
            ['Grid', LayoutGrid],
            ['List', List],
          ]}
        />
      </div>
      {mode === 'List' ? (
        <Panel>
          <Table
            id="projects"
            rows={rows}
            open={open}
            cols={[
              ['Project', 'name'],
              ['Description', 'description'],
              ['Tags', 'tags'],
              ['Created', 'at', (p) => date(p.at)],
              ['Last updated', 'updated', (p) => date(p.updated)],
              ['Assessments', 'count'],
              ['Assets', 'assets'],
              ['Findings', 'findings'],
              ['Actions', null, buttons],
            ]}
          />
        </Panel>
      ) : (
        <div className="cards">
          {rows.map((p) => {
            const I = icons[p.icon] || Folder
            return (
              <Panel key={p.id} className="pad stack">
                <div className="bar">
                  <div className="projecticon">
                    <I />
                  </div>
                  {buttons(p)}
                </div>
                <button className="text-left stack flex-1" onClick={() => open(p)}>
                  <div>
                    <h2 className="row">
                      {p.name}
                      <ArrowUpRight className="muted" />
                    </h2>
                    <p className="mt-2 muted line-clamp-2">{p.description}</p>
                  </div>
                  <div className="row mt-auto">
                    {p.tags
                      .split(',')
                      .filter(Boolean)
                      .map((t, i) => (
                        <span key={i} className="tag">
                          {t}
                        </span>
                      ))}
                    <Badge>{p.archived ? 'Archived' : 'Active'}</Badge>
                  </div>
                  <div className="totals">
                    {['Assessments', 'Assets', 'Findings'].map((s, i) => (
                      <div key={s}>
                        <b>{[p.count, p.assets, p.findings][i]}</b>
                        <small>{s}</small>
                      </div>
                    ))}
                  </div>
                  <small className="muted">
                    Created {date(p.at)} · Updated {date(p.updated)}
                  </small>
                </button>
              </Panel>
            )
          })}
        </div>
      )}
      {!rows.length && mode === 'Grid' && <Empty />}
    </div>
  )
}
