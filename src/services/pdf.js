import { jsPDF } from 'jspdf'
import { date, time, size, levels, colors, dist } from './model'
export async function renderPDF(name, data) {
  const doc = new jsPDF({ compress: true })
  doc.setProperties({ title: name, author: 'SPECTRA' })
  let y = 0
  const muted = '#596879',
    ink = '#172536',
    accent = '#0b7550'
  function text(s, x, y, pt = 10, color = ink, bold = false) {
    doc
      .setFont('helvetica', bold ? 'bold' : 'normal')
      .setFontSize(pt)
      .setTextColor(color)
    doc.text(String(s), x, y)
  }
  function page() {
    doc.setFillColor('#111b26').rect(0, 0, 210, 22, 'F')
    text('S P E C T R A', 16, 14, 13, '#3ddc97', true)
    text('Security Assessment Workspace', 109, 14, 10, '#ffffff')
    doc.setDrawColor('#dae1e6').line(16, 280, 194, 280)
    text('Local export   /   ' + date(Date.now()), 16, 287, 8, muted)
    text('Page ' + doc.getNumberOfPages(), 175, 287, 8, muted)
    y = 35
  }
  function room(h) {
    if (y + h > 274) {
      doc.addPage()
      page()
    }
  }
  function paragraph(value, pt = 10, color = ink, bold = false) {
    if (!value) return
    doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(pt)
    for (let line of doc.splitTextToSize(String(value), 174)) {
      room(pt * 0.48)
      text(line, 16, y, pt, color, bold)
      y += pt * 0.48
    }
    y += 2
  }
  function section(title) {
    room(21)
    y += 4
    doc.setDrawColor('#dae1e6').line(16, y - 4, 194, y - 4)
    paragraph(title, 13, accent, true)
  }
  function metrics(rows) {
    room(28)
    const w = 178 / rows.length
    rows.forEach(([label, v, color], i) => {
      const x = 16 + i * w
      doc.setFillColor('#f1f5f8').rect(x, y, w - 2, 20, 'F')
      text(label, x + 3, y + 6, 8, muted)
      text(v, x + 3, y + 15, 14, color || ink, true)
    })
    y += 29
  }
  page()
  paragraph(name, 21, ink, true)
  if (data.differences) {
    for (let key of ['A', 'B']) {
      let r = data[key]
      paragraph(key + '    ' + r.name, 12, ink, true)
      paragraph(r.id + '    /    ' + r.date, 10, muted)
    }
    section('Findings by severity')
    for (let x of data.chart) paragraph(x.name + '     A: ' + x.A + '      B: ' + x.B)
    section('Record changes')
    for (let r of data.differences) {
      room(18)
      paragraph(r.kind + '   /   ' + r.change, 9, accent, true)
      paragraph(r.name, 11, ink, true)
      const describe = (x) =>
        x ? [x.severity, x.status, x.version, x.type].filter(Boolean).join('   /   ') : 'Not recorded'
      paragraph('A: ' + describe(r.x) + '      B: ' + describe(r.y), 10, muted)
    }
  } else {
    paragraph(
      [data.id, data.source, date(data.at), time(data.at), data.status].join('    /    '),
      10,
      muted
    )
    paragraph(data.description)
    metrics([
      ['Recorded assets', data.assets.length],
      ['Findings', data.findings.length],
      ['Source files', data.reports.length],
      ['Resolved', data.findings.filter((f) => f.status === 'Resolved').length],
    ])
    const values = dist(data.findings)
    metrics(levels.map((l, i) => [l, values[i], colors[i]]))
    section('Findings')
    for (let f of data.findings) {
      room(26)
      paragraph(f.id + '   /   ' + f.severity + '   /   ' + f.status, 9, muted, true)
      paragraph(f.name, 12, ink, true)
      paragraph(f.asset, 10, accent)
      paragraph(f.description)
      paragraph(f.evidence, 9, muted)
      if (f.fix) paragraph('Recommendation: ' + f.fix)
      paragraph(f.reference, 9, muted)
      y += 3
    }
    section('Asset inventory')
    for (let a of data.assets) {
      paragraph(a.name + '   /   ' + a.type, 10, ink, true)
      paragraph(a.tech.map((t) => t.name + ' ' + t.version).join(', '), 9, muted)
      for (let u of a.urls) paragraph(u.method + '   ' + u.name + '   ' + u.status, 9, muted)
    }
    section('Source reports')
    for (let r of data.reports) paragraph(r.name + '   /   ' + size(r.size))
    if (data.notes.length) {
      section('Analyst notes')
      for (let n of data.notes) paragraph(n.text)
    }
  }
  doc.save(name + '.pdf')
}
