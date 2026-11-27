// Serves the static export in out/ under the GitHub Pages base path, e.g.
// http://localhost:4000/diamond/en/ — a faithful local preview of the deployed site.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const port = Number(process.env.PORT ?? 4000)
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '/diamond'
const outDir = path.resolve(import.meta.dirname, '..', 'out')
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon',
}

http.createServer((req, res) => {
  const url = decodeURIComponent((req.url ?? '/').split('?')[0])
  if (!url.startsWith(base + '/') && url !== base) {
    res.writeHead(302, { Location: base + '/' }).end()
    return
  }
  let file = path.join(outDir, url.slice(base.length))
  if (!file.startsWith(outDir)) return res.writeHead(400).end()
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html')
  if (!fs.existsSync(file)) {
    const nf = path.join(outDir, '404.html')
    res.writeHead(404, { 'Content-Type': types['.html'] })
    return fs.existsSync(nf) ? fs.createReadStream(nf).pipe(res) : res.end('Not found')
  }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] ?? 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
}).listen(port, () => console.log(`Preview: http://localhost:${port}${base}/`))
