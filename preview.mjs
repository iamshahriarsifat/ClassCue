import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript', '.svg':'image/svg+xml', '.woff2':'font/woff2' }
const root = new URL('./web/', import.meta.url)
const port = Number(process.env.PORT || 5173)
createServer(async (req,res) => {
  const path = req.url.split('?')[0]
  const name = path === '/' ? 'index.html' : path.slice(1)
  try {
    if (!/^[-a-zA-Z0-9_.]+$/.test(name) || !mime[extname(name)]) throw Error()
    const body = await readFile(new URL(name,root))
    res.writeHead(200, {'Content-Type':mime[extname(name)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
    res.end(body)
  } catch {
    res.writeHead(404).end()
  }
}).listen(port,'127.0.0.1',()=>console.log('ClassCue demo http://127.0.0.1:'+port))
