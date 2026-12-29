import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { homedir } from 'node:os'

const mime = { '.png':'image/png', '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript', '.svg':'image/svg+xml', '.woff2':'font/woff2' }
mime['.webmanifest']='application/manifest+json'
const root = new URL('./web/', import.meta.url)
const port = Number(process.env.PORT || 5173)
export function preview() { return createServer(async (req,res) => {
  const path = req.url.split('?')[0]
  if(path==='/contact') {
    if(req.headers.host!=='127.0.0.1:'+req.socket.localPort || req.headers['sec-fetch-site']!=='same-origin')
      return res.writeHead(403).end()
    res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store','Cross-Origin-Resource-Policy':'same-origin'})
    const contactFile=join(homedir(),'.classcue','whatsapp.txt')
    const whatsapp=process.env.CLASSCUE_WHATSAPP ?? (await readFile(contactFile,'utf8').catch(()=>'')).trim()
    return res.end(JSON.stringify({whatsapp}))
  }
  const name = path === '/' ? 'index.html' : path.slice(1)
  try {
    if (!/^[-a-zA-Z0-9_.]+$/.test(name) || !mime[extname(name)]) throw Error()
    const body = await readFile(new URL(name,root))
    res.writeHead(200, {'Content-Type':mime[extname(name)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
    res.end(body)
  } catch {
    res.writeHead(404).end()
  }
}) }
if(import.meta.main) preview().listen(port,'127.0.0.1',()=>console.log('ClassCue demo http://127.0.0.1:'+port))
