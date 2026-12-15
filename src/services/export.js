import { useStore } from './store'
import { original } from './store'
import { toast } from 'sonner'
export function download(file, name) {
  const url = URL.createObjectURL(file),
    a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export async function reportFile(r) {
  const file = await original(r.id)
  if (file) {
    download(file, r.name)
    useStore.getState().log('Export', r, 'Original downloaded')
  } else toast.error('File not found')
}
export async function exportData(name, data, pdf = false, r = { id: 'workspace', name }) {
  try {
    if (pdf) {
      const { renderPDF } = await import('./pdf')
      await renderPDF(name, data)
    } else
      download(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), name + '.json')
    useStore.getState().log('Export', r, 'Report exported')
  } catch (e) {
    toast.error(e.message)
  }
}
