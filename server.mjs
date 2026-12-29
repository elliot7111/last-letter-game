import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
const html = readFileSync('dist/index.html')
const health = readFileSync('dist/api/health')
// Run the same bundled puzzle generator as the offline game. No request data is code.
const source=html.toString()
const puzzle=new Function(source.slice(source.indexOf('const dailyBank='),source.indexOf('function home20('))+';return puzzle20')()
let boardDay=-1,solution,entries=new Map()
async function leaderboard(req,res){
 const reply=(status,data={})=>{
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'})
  res.end(JSON.stringify(data))
 }
 try{
  let score
  if(req.method==='POST'){
   if(req.headers['content-type']!=='application/json')return reply(415)
   let body=''
   req.setEncoding('utf8')
   for await(const chunk of req){body+=chunk;if(body.length>2048)return reply(413)}
   score=JSON.parse(body)
   if(!score)return reply(400)
  }else if(req.method!=='GET')return reply(405)
  const day=Math.floor(Date.now()/86400000)
  if(day!==boardDay){boardDay=day;entries.clear();solution=puzzle(day).path}
  if(score){
   const {id,name,hints,moves,route}=score
   if(score.day!==day||typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id)||
      typeof name!=='string'||!name.trim()||!/^[_ .\p{L}\p{N}-]{2,18}$/u.test(name)||
      !Number.isSafeInteger(hints)||hints<0||hints>9999||!Number.isSafeInteger(moves)||moves<6||moves>9999||
      JSON.stringify(route)!==JSON.stringify(solution))return reply(400)
   if(!entries.has(id)){
    if(entries.size>=10000)return reply(429)
    entries.set(id,{name,moves,hints})
   }
  }
  const scores=Array.from(entries.values()).sort((a,b)=>a.hints-b.hints||a.moves-b.moves)
  let rank=0
  const rows=scores.slice(0,100).map((s,i)=>{
   if(!i||s.hints!==scores[i-1].hints||s.moves!==scores[i-1].moves)rank=i+1
   return {...s,rank}
  })
  reply(200,{day,rows,total:scores.length})
 }catch{reply(400)}
}
const port = Number(process.env.PORT || 8080)
const server = createServer((req,res)=>{
  const path = req.url.split('?')[0]
  if(path==='/api/daily')return leaderboard(req,res)
  if (!['GET','HEAD'].includes(req.method)) {res.writeHead(405).end();return}
  if (!['/','/index.html','/api/health'].includes(path)) {res.writeHead(404).end();return}
  const check = path === '/api/health'
  res.writeHead(200, {'Content-Type':check?'application/json':'text/html; charset=utf-8','Cache-Control':'no-cache'})
  res.end(check?health:html)
})
server.listen(port,'0.0.0.0',()=>console.log('Listening on port '+server.address().port))
