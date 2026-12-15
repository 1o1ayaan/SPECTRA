import {
  ReactFlow,
  ReactFlowProvider,
  Controls,
  MiniMap,
  Background,
  Handle,
  Position,
  useReactFlow,
  useNodesState,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useEffect, useMemo, useState, useRef } from 'react'
import {
  Boxes,
  Bug,
  Folder,
  FileText,
  Layers,
  Maximize,
  Minimize,
  RotateCcw,
  Download,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { useW } from '../services/workspace'
import { Btn, Head, SearchBox, Select, Panel, Empty, Menu } from '../components/ui'
import { has } from '../services/model'
import { download } from '../services/export'
const kinds = {
  Project: [Folder, 'var(--accent)'],
  Assessment: [FileText, '#60a5fa'],
  Asset: [Boxes, '#eab308'],
  Technology: [Layers, '#af91fb'],
  Finding: [Bug, '#f97316'],
}
function Node({ data: d }) {
  let [I, c] = kinds[d.kind]
  return (
    <div className="graphnode" style={{ '--node': c }}>
      <Handle type="target" position={Position.Left} />
      <I />
      <div>
        <small>{d.kind}</small>
        <p className="truncate" title={d.name}>
          {d.name}
        </p>
      </div>
      <Handle type="source" position={Position.Right} />
    </div>
  )
}
const nodeTypes = { record: Node }
function Graph() {
  const { projects, assessments, assets, findings, go, show, pref, theme } = useW()
  const [pid, project] = useState(projects.find((x) => x.id === pref.project)?.id || projects[0]?.id),
    [aid, choose] = useState(''),
    [hidden, hide] = useState([]),
    [q, set] = useState(''),
    [selected, select] = useState(''),
    [full, expand] = useState(false),
    [limit, more] = useState(4),
    ref = useRef()
  const { fitView, setCenter } = useReactFlow()
  const p = projects.find((x) => x.id === pid),
    list = assessments.filter((x) => x.project === pid),
    a = list.find((x) => x.id === aid) || list[0]
  const layout = useMemo(() => {
    const ns = [],
      edges = []
    function add(kind, r, col, y, parent) {
      if (hidden.includes(kind) || !r) return
      const id = r.id
      ns.push({ id, type: 'record', position: { x: col * 300, y }, data: { kind, name: r.name, r } })
      if (parent && ns.some((x) => x.id === parent))
        edges.push({ id: parent + '-' + id, source: parent, target: id })
    }
    add('Project', p, 0, 0)
    if (!a) return { ns, edges }
    add('Assessment', a, 1, 0, p.id)
    const recorded = assets.filter((x) => x.assessment === a.id),
      matches = recorded.filter((x) =>
        has(
          [
            x.name,
            ...x.tech.map((t) => t.name),
            ...a.findings.filter((f) => f.asset === x.name).map((f) => f.name),
          ],
          q
        )
      )
    const shown = (q ? matches : recorded).slice(0, q ? undefined : limit)
    let y = 0
    for (let asset of shown) {
      let count = 0,
        start = y
      const children = [
        ...asset.tech.map((t, i) => ['Technology', { ...t, id: asset.id + '-T' + i, asset }]),
        ...findings
          .filter((f) => f.assessment === a.id && f.asset === asset.name)
          .map((f) => ['Finding', f]),
      ].filter(([kind]) => !hidden.includes(kind))
      const pos = start + Math.max(children.length - 1, 0) * 42
      add('Asset', asset, 2, pos, a.id)
      for (const [k, r] of children) {
        add(k, r, 3, start + count * 84, asset.id)
        count++
      }
      y += Math.max(count, 1) * 84 + 22
    }
    for (const f of findings.filter(
      (f) => f.assessment === a.id && !recorded.some((x) => x.name === f.asset)
    )) {
      add('Finding', f, 2, y, a.id)
      y += 84
    }
    ns.slice(0, 2).forEach((n) => (n.position.y = Math.max(0, y / 2 - 50)))
    return { ns, edges }
  }, [p, a, hidden, limit, assets, findings, q])
  const [nodes, setNodes, onNodesChange] = useNodesState([])
  function reset() {
    setNodes(layout.ns)
    select('')
    setTimeout(() => fitView({ padding: 0.1, duration: pref.reduce ? 0 : 220 }), 60)
  }
  useEffect(reset, [layout, full])
  const current = nodes.find((n) => n.id === selected)?.data
  const near = new Set([
    selected,
    ...layout.edges
      .filter((e) => [e.source, e.target].includes(selected))
      .flatMap((e) => [e.source, e.target]),
  ])
  async function capture() {
    try {
      const { toBlob } = await import('html-to-image')
      const blob = await toBlob(ref.current, {
        backgroundColor: getComputedStyle(document.documentElement).getPropertyValue('--side'),
        filter: (n) => !n.classList?.contains('react-flow__panel') && !n.classList?.contains('inspect'),
      })
      if (blob) download(blob, 'Asset graph.png')
      else throw Error()
    } catch {
      toast.error('Could not render graph image')
    }
  }
  const result = nodes.find((n) => has(n.data.name, q))
  return (
    <div className={'stack graphpage ' + (full ? 'full pad' : '')}>
      <Head title="Asset Graph">
        <Btn icon={RotateCcw} onClick={reset}>
          Reset layout
        </Btn>
        <Btn icon={Download} onClick={capture}>
          Export PNG
        </Btn>
        <Btn icon={full ? Minimize : Maximize} label="Fullscreen" onClick={() => expand(!full)} />
      </Head>
      <div className="row">
        <Select
          label="Project"
          value={pid || ''}
          options={projects.map((x) => [x.id, x.name])}
          onChange={(v) => {
            project(v)
            choose('')
            more(4)
          }}
        />
        {a && (
          <Select
            label="Assessment"
            value={a.id}
            options={list.map((x) => [x.id, x.name])}
            onChange={choose}
          />
        )}
        <SearchBox
          value={q}
          onChange={set}
          placeholder="Find a node…"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && result) {
              select(result.id)
              setCenter(result.position.x + 110, result.position.y + 32, { zoom: 1 })
            }
          }}
        />
        {['Technology', 'Finding'].map((k) => (
          <Btn
            key={k}
            kind={hidden.includes(k) ? '' : 'accent'}
            onClick={() => hide(hidden.includes(k) ? hidden.filter((x) => x !== k) : [...hidden, k])}
          >
            {k}
          </Btn>
        ))}
        {a?.assets.length > 4 && (
          <Btn onClick={() => more(limit === 4 ? a.assets.length : 4)}>
            {limit === 4 ? 'Expand all' : 'Collapse group'}
          </Btn>
        )}
      </div>
      <div ref={ref} className="canvas panel">
        {p ? (
          <ReactFlow
            nodes={nodes.map((n) => ({
              ...n,
              style: { opacity: selected && !near.has(n.id) ? 0.28 : 1 },
            }))}
            edges={layout.edges.map((e) => ({
              ...e,
              style: {
                stroke:
                  selected && [e.source, e.target].includes(selected) ? 'var(--accent)' : 'var(--muted)',
                strokeWidth: 1.5,
              },
            }))}
            onNodesChange={onNodesChange}
            nodesConnectable={false}
            deleteKeyCode={null}
            nodeTypes={nodeTypes}
            onNodeClick={(_, n) => select(n.id)}
            onPaneClick={() => select('')}
            colorMode={theme}
            fitView
            minZoom={0.04}
          >
            <Background gap={18} size={1.3} />
            <Controls showInteractive={false} />
            <MiniMap pannable zoomable nodeColor={(n) => kinds[n.data.kind][1]} />
          </ReactFlow>
        ) : (
          <Empty />
        )}
        {current && (
          <div className="inspect panel pad stack">
            <div className="bar">
              {current.kind}
              <Btn label="Close" icon={X} onClick={() => select('')} />
            </div>
            <h2>{current.name}</h2>
            <code>{selected}</code>
            <span>
              {current.r.type || current.r.category || current.r.severity || current.r.description}
            </span>
            <Btn
              onClick={() => {
                expand(false)
                if (current.kind === 'Asset' || current.kind === 'Technology')
                  show('asset', current.r.asset || current.r)
                else if (current.kind === 'Finding') show('finding', current.r)
                else go('/' + current.kind.toLowerCase() + 's/' + selected)
              }}
            >
              Inspect record
            </Btn>
          </div>
        )}
      </div>
    </div>
  )
}
export default function GraphPage() {
  return (
    <ReactFlowProvider>
      <Graph />
    </ReactFlowProvider>
  )
}
