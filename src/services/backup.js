import { z } from 'zod'
import { original } from './store'
import { download } from './export'
import { levels, states } from './model'
const str = z.string(),
  id = str.regex(/^[A-Za-z0-9-]+$/),
  record = z.object({
    id,
    name: str,
    at: z.number(),
    updated: z.number().optional(),
    archived: z.boolean().optional(),
    deleted: z.number().nullish(),
  })
const asset = z.object({
  id,
  name: str,
  type: str,
  tech: z.array(z.object({ name: str, category: str, version: str })),
  urls: z.array(
    z.object({
      name: str,
      method: str,
      status: z.union([str, z.number()]),
      content: str,
      notes: str,
      undocumented: z.boolean().optional(),
      jsSecretReported: z.boolean().optional(),
    })
  ),
})
const finding = z.object({
  id,
  name: str,
  asset: str,
  severity: z.enum(levels),
  status: z.enum(states),
  description: str,
  evidence: str,
  fix: str,
  reference: str,
})
const schema = z.object({
  version: z.literal(1),
  projects: z.array(
    record.extend({ description: str, tags: str, icon: z.number().optional(), updated: z.number() })
  ),
  assessments: z.array(
    record.extend({
      project: id,
      description: str,
      assets: z.array(asset),
      findings: z.array(finding),
      source: str,
      status: str,
      size: z.number(),
    })
  ),
  reports: z.array(
    record.extend({
      project: id,
      assessment: id,
      hash: str.optional(),
      type: z.enum(['JSON', 'JSONL', 'CSV', 'TXT', 'PNG', 'JPG', 'JPEG', 'PDF']),
      size: z.number(),
      folder: str,
      source: str,
      tags: str,
      description: str,
    })
  ),
  logs: z.array(record.extend({ category: str, action: str, record: id, project: id, assessment: id })),
  notes: z.array(z.object({ id, parent: id, text: str, at: z.number() })),
  marks: z.array(id),
  changes: z.record(id, z.object({ status: str, updated: z.number() })),
})
const settings = z.object({
  name: str,
  workspace: str,
  theme: z.enum(['Dark', 'Light', 'System']),
  accent: str.regex(/^#[a-f0-9]{6}$/i),
  avatar: str.regex(/^(data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+)?$/),
  closed: z.array(str),
  recent: z.array(str).optional(),
  home: str.regex(/^[a-z]+$/),
  size: z.number().min(12).max(17),
  project: str,
  density: z.enum(['Comfortable', 'Compact']),
  small: z.boolean().optional(),
  toast: z.boolean(),
  notify: z.boolean(),
  sound: z.boolean(),
  reduce: z.boolean().optional(),
  read: z.number().optional(),
  filters: z.record(str, z.array(z.object({ name: str, f: z.record(str, str) }))).optional(),
})
export function dataURL(file) {
  return new Promise((resolve, reject) => {
    let reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => resolve(reader.result)
    reader.readAsDataURL(file)
  })
}
export async function backup(db, pref) {
  const files = {}
  for (const r of db.reports) files[r.id] = (await dataURL(await original(r.id))).split(',')[1]
  download(
    new Blob([JSON.stringify({ db, pref, files })], { type: 'application/json' }),
    'Spectra-workspace.json'
  )
}
export async function restore(file) {
  const raw = JSON.parse(await file.text()),
    db = schema.parse(raw.db),
    pref = settings.parse(raw.pref)
  const records = [
    ...db.projects,
    ...db.assessments,
    ...db.reports,
    ...db.assessments.flatMap((a) => [...a.findings, ...a.assets]),
  ]
  if (new Set(records.map((r) => r.id)).size !== records.length)
    throw Error('Duplicate record identifier')
  if (
    !db.assessments.every((a) => db.projects.some((p) => p.id === a.project)) ||
    !db.reports.every((r) =>
      db.assessments.some((a) => a.id === r.assessment && a.project === r.project)
    )
  )
    throw Error('Broken record links')
  const files = db.reports.map((r) => {
    const bytes = Uint8Array.from(atob(raw.files[r.id]), (c) => c.charCodeAt(0))
    if (bytes.length !== r.size) throw Error('File size mismatch')
    return [
      r.id,
      new Blob([bytes], {
        type:
          { PNG: 'image/png', JPG: 'image/jpeg', JPEG: 'image/jpeg', PDF: 'application/pdf' }[r.type] ||
          'text/plain',
      }),
    ]
  })
  return { db, files, pref }
}
