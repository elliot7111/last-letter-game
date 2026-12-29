import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
const html = readFileSync('dist/index.html')
const health = readFileSync('dist/api/health')
const port = Number(process.env.PORT || 8080)
const server = createServer((req,res)=>{
  const path = req.url.split('?')[0]
  if (!['GET','HEAD'].includes(req.method)) {res.writeHead(405).end();return}
  if (!['/','/index.html','/api/health'].includes(path)) {res.writeHead(404).end();return}
  const check = path === '/api/health'
  res.writeHead(200, {'Content-Type':check?'application/json':'text/html; charset=utf-8','Cache-Control':'no-cache'})
  res.end(check?health:html)
})
server.listen(port,'0.0.0.0',()=>console.log('Listening on port '+server.address().port))
