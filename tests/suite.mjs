import { preview } from 'vite'
import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
await mkdir('qa', { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
let failed = []
try {
  for (const file of ['workflow', 'interactions', 'controls', 'review', 'layout']) {
    const child = spawn(process.execPath, ['tests/' + file + '.mjs'], {
      stdio: 'inherit',
      env: { ...process.env, BASE: 'http://127.0.0.1:' + server.httpServer.address().port },
    })
    const code = await new Promise((resolve) => child.once('exit', resolve))
    if (code !== 0) failed.push(file)
  }
} finally {
  await server.close()
}
if (failed.length) throw Error('Failed suites: ' + failed.join(', '))
console.log('All browser checks passed')
