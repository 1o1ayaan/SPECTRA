import { blank, day, event, sources, states, levels } from './model.js'
const catalog = [
  ['Atlas Cloud', 'atlas', 'Cloud services and public application inventory', 'Cloud, Production'],
  ['Meridian Pay', 'meridian', 'Payment portal and partner integrations', 'Finance, API'],
  ['Orbit Commerce', 'orbit', 'Online storefront and order management', 'Commerce, Web'],
  ['Vertex Labs', 'vertex', 'Engineering applications and internal tools', 'Internal, Dev'],
  ['Pioneer Health', 'pioneer', 'Patient portal and appointment services', 'Healthcare, Web'],
  ['Helix Systems', 'helix', 'Identity services and shared infrastructure', 'Identity, Cloud'],
  ['Nimbus Mobile', 'nimbus', 'Mobile application and supporting APIs', 'Mobile, API'],
  ['Keystone Data', 'keystone', 'Reporting and analytics platform', 'Data, Staging'],
]
const titles = [
  'External surface review',
  'API security assessment',
  'Web application review',
  'Infrastructure audit',
  'Portal assessment',
  'Identity controls review',
  'Mobile API assessment',
  'Cloud configuration audit',
]
const domains = [
  'portal',
  'api',
  'docs',
  'static',
  'accounts',
  'store',
  'support',
  'status',
  'billing',
  'app',
  'media',
  'auth',
  'files',
  'events',
  'jobs',
  'admin',
  'help',
  'staging',
  'reports',
  'shop',
  'www',
  'edge',
  'service',
  'data',
  'dashboard',
  'ops',
  'dev',
  'cdn',
]
// Distribute reviews across 24 equal intervals, newest first.
const ages = [0, 1, 2, 1, 2, 3, 1, 1, 2, 1, 3, 2, 1, 2, 1, 3, 2, 1, 2, 2, 1, 2, 1, 3]
  .reverse()
  .flatMap((count, bucket) =>
    Array.from({ length: count }, (_, j) => bucket * 3.75 + (j * 3.35) / count)
  )
const issues = [
  ['Access review overdue', 'Request an updated access review from the service owner.'],
  ['Missing retention policy', 'Document and approve a retention period.'],
  ['Incomplete audit coverage', 'Confirm coverage with the logging team.'],
  ['Outdated component inventory', 'Reconcile the inventory with the latest release.'],
  ['Ownership not recorded', 'Assign a primary and backup owner.'],
  ['Certificate renewal pending', 'Confirm the renewal date with operations.'],
  ['Unapproved configuration change', 'Review the change record and obtain approval.'],
  ['Backup review pending', 'Document the most recent recovery exercise.'],
]
const software = [
  ['React', 'Framework', '19.1'],
  ['NGINX', 'Web server', '1.28'],
  ['Node.js', 'Runtime', '22'],
  ['Vue', 'Framework', '3.5'],
  ['Caddy', 'Web server', '2.9'],
  ['Go', 'Runtime', '1.24'],
]
export function seed(now = Date.now(), evidence) {
  const db = blank(),
    files = []
  for (let p = 0; p < 8; p++) {
    const [name, slug, description, tags] = catalog[p],
      project = 'PRJ-00' + (p + 1)
    const pr = {
      id: project,
      name,
      description,
      tags,
      at: now - (89 - p * 0.4) * day,
      updated: 0,
      icon: p,
    }
    db.projects.push(pr)
    db.logs.push(event('Project', pr, 'Project created', pr.at))
    for (let round = 0; round < 5; round++) {
      const i = round * 8 + p,
        id = 'ASM-' + (1040 - i),
        age = ages[i]
      const at = Math.floor(now - age * day - (25 + i * 13) * 60000),
        source = sources[(p + round) % 5]
      pr.updated = Math.max(at, pr.updated)
      const a = {
        id,
        project,
        at,
        source,
        name: titles[p] + (round ? ' · R' + (5 - round) : ''),
        status: 'Completed',
        description: 'Recorded review of ' + name + ' covering ' + tags.toLowerCase() + ' services.',
        assets: [],
        findings: [],
        size: 0,
      }
      let count = 7 + Number((round * 3 + p) % 8 < 4) + (round === 0 ? 3 : round === 4 ? -3 : 0)
      for (let j = 0; j < count; j++) {
        const domain = slug + '.example.com',
          type = [
            'Domain',
            'Subdomain',
            'IP address',
            'Application',
            'Technology',
            'Subdomain',
            'Subdomain',
            'Subdomain',
            'Subdomain',
            'Subdomain',
            'Subdomain',
          ][j]
        let [tech, category, version] = software[(p + j + (j === 4 ? round : 0)) % 6],
          host =
            j === 0
              ? domain
              : j === 2
                ? '192.0.2.' + (p + 1)
                : j === 3
                  ? name + ' Console'
                  : j === 4
                    ? tech
                    : domains[j === 1 ? 1 : (j + round * 4) % 28] + '.' + domain
        a.assets.push({
          id: id + '-A' + (j + 1),
          name: host,
          type,
          tech: [{ name: tech, version, category }],
          urls: [0, 1, 5, 6].includes(j)
            ? [
                {
                  name: 'https://' + host + '/overview',
                  method: 'GET',
                  status: 200,
                  content: 'text/html',
                  notes: 'Archived response metadata',
                },
              ]
            : [],
        })
      }
      let num = [5, 3, 4, 2, 3, 1, 4, 2][(p + round) % 8]
      for (let j = 0; j < num; j++) {
        let index = db.assessments.reduce((n, r) => n + r.findings.length, 0) + j
        const [title, fix] = issues[(p + j + (j > 1 ? round : 0)) % 8],
          asset = a.assets[j % count].name
        const level = [0, 1, 2, 3, 4, 2, 3, 1, 2, 3, 2, 1, 3, 4, 2][(index + (j === 0 ? round : 0)) % 15]
        a.findings.push({
          id: 'FND-' + (3001 + index),
          name: title,
          asset,
          severity: levels[level],
          status: states[[0, 1, 4, 2, 4, 3, 4, 0, 5, 4, 0][index % 11]],
          description:
            title +
            ' for ' +
            asset +
            '. The review record is missing final sign-off from the responsible team.',
          evidence:
            'Control register • Item ' +
            (index + 100) +
            '\nService: ' +
            asset +
            '\nReview: ' +
            title +
            '\nSource: ' +
            source,
          fix,
          reference: 'Internal control register / ' + (index + 100),
        })
      }
      db.assessments.push(a)
      db.notes.push({
        id: 'NOTE-' + i,
        parent: id,
        text:
          '**Review summary**\n\nVerified ' +
          count +
          ' asset records against the ' +
          name +
          ' inventory. Follow up with the service owner on outstanding items.',
        at,
      })
      db.logs.push(event('Assessment', a, 'Assessment saved', at))
      for (let j = 0; j < (i % 2 === 0 ? 2 : 1); j++) {
        const text = j ? a.findings.map((f) => f.evidence).join('\n\n') : JSON.stringify(a, null, 2)
        const screenshot = i === 0 && j === 1 && evidence
        const file = screenshot || new Blob([text], { type: j ? 'text/plain' : 'application/json' })
        const r = {
          id: 'RPT-' + (2000 + files.length),
          name: screenshot
            ? 'atlas-control-register.png'
            : slug + '-' + id.toLowerCase() + (j ? '-evidence.txt' : '.json'),
          type: screenshot ? 'PNG' : j ? 'TXT' : 'JSON',
          source,
          project,
          assessment: id,
          at,
          size: file.size,
          tags,
          folder: j ? 'Evidence' : 'Source reports',
          description: a.description,
        }
        files.push([r.id, file])
        db.reports.push(r)
        a.size += r.size
        db.logs.push(event('Report', r, 'Report imported', at - 60000 - j))
      }
    }
  }
  db.logs.sort((a, b) => b.at - a.at)
  db.marks = ['PRJ-001', 'ASM-1040', 'FND-3001', 'ASM-1040-A1', 'RPT-2000']
  return { db, files }
}
export async function demo() {
  const response = await fetch('/control-register.png')
  if (!response.ok) throw Error('Demo evidence is unavailable')
  return seed(Date.now(), await response.blob())
}
