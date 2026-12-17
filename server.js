import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { data } from './data.js'

const types = { '/dm-sans.woff2':'font/woff2', '/OFL.txt':'text/plain', '/index.html':'text/html', '/style.css':'text/css', '/app.js':'text/javascript', '/metrics.js':'text/javascript' }
const port = Number(process.env.PORT || 3000)
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost')
  if (url.pathname === '/api/usage.json') {
    const service = url.searchParams.get('service')
    const rows = data.rows.filter(r => !service || r.service === service)
    res.writeHead(200, {'Content-Type':'application/json'})
    return res.end(JSON.stringify({ rows, notes: data.notes }))
  }
  const path = url.pathname === '/' ? '/index.html' : url.pathname
  if (!Object.hasOwn(types,path)) return res.writeHead(404).end()
  try {
    const content = await readFile('public' + path)
    res.writeHead(200, {'Content-Type': types[path] + (types[path].startsWith('text/') ? '; charset=utf-8' : '')})
    res.end(content)
  } catch {
    res.writeHead(500).end('Unable to load page')
  }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
