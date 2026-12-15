import { useState, useEffect, useRef, useMemo } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { json } from '@codemirror/lang-json'
import { EditorView } from '@codemirror/view'
import { SearchCursor } from '@codemirror/search'
import {
  Maximize,
  Minimize,
  Download,
  Copy,
  WrapText,
  ChevronDown,
  ChevronUp,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { toast } from 'sonner'
import { Btn, Select, SearchBox, Menu, Loading, Empty } from './ui'
import { useW } from '../services/workspace'
import { original } from '../services/store'
import { download } from '../services/export'
import { size } from '../services/model'
function ImageFile({ file, zoom }) {
  const [url, set] = useState()
  useEffect(() => {
    const u = URL.createObjectURL(file)
    set(u)
    return () => URL.revokeObjectURL(u)
  }, [file])
  return <img src={url} style={{ width: zoom + '%' }} alt="Saved evidence" />
}
function Pdf({ file, zoom }) {
  const ref = useRef(),
    [num, set] = useState(1),
    [doc, load] = useState(),
    [error, fail] = useState()
  useEffect(() => {
    let stopped = false,
      task
    async function read() {
      const pdf = await import('pdfjs-dist'),
        worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
      pdf.GlobalWorkerOptions.workerSrc = worker.default
      if (stopped) return
      task = pdf.getDocument({
        data: await file.arrayBuffer(),
        isEvalSupported: false,
        useSystemFonts: true,
      })
      const d = await task.promise
      if (!stopped) load(d)
    }
    read().catch((e) => fail(e.message))
    return () => {
      stopped = true
      task?.destroy()
    }
  }, [file])
  useEffect(() => {
    if (!doc) return
    let task,
      stop = false
    doc
      .getPage(num)
      .then((page) => {
        if (stop) return
        const canvas = ref.current,
          viewport = page.getViewport({ scale: zoom / 75 })
        canvas.width = viewport.width
        canvas.height = viewport.height
        task = page.render({ canvas, viewport })
        return task.promise
      })
      .catch((e) => {
        if (!stop) fail(e.message)
      })
    return () => {
      stop = true
      task?.cancel()
    }
  }, [doc, zoom, num])
  return error ? (
    <Empty>{error}</Empty>
  ) : doc ? (
    <>
      <div className="row justify-center py-2">
        <Btn disabled={num === 1} onClick={() => set(num - 1)}>
          Previous
        </Btn>
        {num} / {doc.numPages}
        <Btn disabled={num >= doc.numPages} onClick={() => set(num + 1)}>
          Next
        </Btn>
      </div>
      <canvas ref={ref} />
    </>
  ) : (
    <Loading />
  )
}
function TextFile({ text, type, full }) {
  const { theme } = useW(),
    view = useRef(),
    [mode, set] = useState(['JSON', 'JSONL'].includes(type) ? 'JSON' : 'Plain text'),
    [wrap, toggle] = useState(true),
    [q, search] = useState('')
  const extensions = useMemo(
    () => [...(mode === 'JSON' ? [json()] : []), ...(wrap ? [EditorView.lineWrapping] : [])],
    [mode, wrap]
  )
  function find(next = true) {
    const v = view.current
    if (!v || !q) return
    const { doc, selection } = v.state
    const seek = (from, to) => {
      let cursor = new SearchCursor(doc, q, from, to, (s) => s.toLowerCase()),
        hit
      while (!cursor.next().done) {
        hit = cursor.value
        if (next) break
      }
      return hit
    }
    const hit = next
      ? seek(selection.main.to, doc.length) || seek(0, doc.length)
      : seek(0, selection.main.from) || seek(0, doc.length)
    if (!hit) return toast.info('No matches')
    v.dispatch({
      selection: { anchor: hit.from, head: hit.to },
      effects: EditorView.scrollIntoView(hit.from, { y: 'center' }),
    })
    v.focus()
  }
  async function copy(selection) {
    const v = view.current,
      range = v.state.selection.main
    const data = selection ? v.state.sliceDoc(range.from, range.to) : text
    if (!data) return toast.info('Select text first')
    try {
      await navigator.clipboard.writeText(data)
      toast.success('Copied')
    } catch {
      toast.error('Clipboard unavailable')
    }
  }
  return (
    <>
      <div className="row p-3">
        <SearchBox
          placeholder="Find in file…"
          value={q}
          onChange={search}
          onKeyDown={(e) => {
            if (e.key === 'Enter') find(!e.shiftKey)
          }}
        />
        <Btn icon={ChevronUp} label="Previous match" disabled={!q} onClick={() => find(false)} />
        <Btn icon={ChevronDown} label="Next match" disabled={!q} onClick={() => find()} />
        <Select label="Language" options={['JSON', 'Plain text']} value={mode} onChange={set} />
        <Btn
          icon={WrapText}
          kind={wrap ? 'accent' : ''}
          aria-pressed={wrap}
          label="Word wrap"
          onClick={() => toggle(!wrap)}
        />
        <Menu
          items={[
            ['Copy selection', () => copy(true)],
            ['Copy all', () => copy(false)],
          ]}
        >
          <button className="btn">
            <Copy />
            Copy
          </button>
        </Menu>
      </div>
      <CodeMirror
        value={text}
        height={full ? 'calc(100dvh - 154px)' : '52dvh'}
        theme={theme}
        readOnly
        extensions={extensions}
        basicSetup={{
          lineNumbers: true,
          foldGutter: true,
          highlightActiveLine: false,
          autocompletion: false,
        }}
        onCreateEditor={(v) => (view.current = v)}
      />
    </>
  )
}
export default function Viewer({ report, file: provided }) {
  const [file, setFile] = useState(provided),
    [text, setText] = useState(),
    [error, setError] = useState(''),
    [full, expand] = useState(false),
    [zoom, setZoom] = useState(100)
  const binary = ['PNG', 'JPEG', 'JPG', 'PDF'].includes(report.type)
  useEffect(() => {
    let stopped = false
    async function read() {
      const f = provided || (await original(report.id))
      if (!f) throw Error('Original unavailable')
      if (!stopped) setFile(f)
      if (!binary) {
        const t = await f.text()
        if (!stopped) setText(t)
      }
    }
    read().catch((e) => setError(e.message))
    return () => {
      stopped = true
    }
  }, [report.id, provided, binary])
  useEffect(() => {
    function key(e) {
      if (e.key === 'Escape' && full) {
        e.preventDefault()
        e.stopPropagation()
        expand(false)
      }
    }
    document.addEventListener('keydown', key, true)
    return () => document.removeEventListener('keydown', key, true)
  }, [full])
  if (error) return <Empty>{error}</Empty>
  if (!file) return <Loading />
  return (
    <div className={'panel viewer ' + (full ? 'full' : '')}>
      <div className="bar p-3">
        <div className="min-w-0 truncate">
          <b>{report.name}</b>{' '}
          <small className="muted">
            {report.type} · {size(file.size)}
          </small>
        </div>
        <div className="row">
          {binary && (
            <>
              <Btn
                icon={ZoomOut}
                label="Zoom out"
                disabled={zoom <= 25}
                onClick={() => setZoom(zoom - 25)}
              />
              {zoom}%
              <Btn
                icon={ZoomIn}
                label="Zoom in"
                disabled={zoom >= 300}
                onClick={() => setZoom(zoom + 25)}
              />
            </>
          )}
          <Btn icon={Download} label="Download original" onClick={() => download(file, report.name)} />
          <Btn
            label={full ? 'Exit fullscreen' : 'Fullscreen'}
            icon={full ? Minimize : Maximize}
            onClick={() => expand(!full)}
          />
        </div>
      </div>
      {binary ? (
        <div className="filepreview" style={{ maxHeight: full ? 'calc(100dvh - 100px)' : undefined }}>
          {report.type === 'PDF' ? (
            <Pdf file={file} zoom={zoom} />
          ) : (
            <ImageFile file={file} zoom={zoom} />
          )}
        </div>
      ) : text === undefined ? (
        <Loading />
      ) : (
        <TextFile text={text} type={report.type} full={full} />
      )}
    </div>
  )
}
