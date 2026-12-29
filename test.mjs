import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
test('Only public files are built',()=>{
  assert.deepEqual(readdirSync('dist').sort(),['api','index.html'])
  assert.deepEqual(readdirSync('dist/api'),['health'])
  assert.ok(readFileSync('dist/index.html').equals(readFileSync('site/index.html')))
})
test('Public routes and game controls', {timeout:15000},async t=>{
  const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'0'}})
  t.after(()=>child.kill())
  const [line]=await once(child.stdout,'data')
  const root='http://127.0.0.1:'+String(line).trim().split(' ').at(-1)
  const health=await fetch(root+'/api/health')
  assert.equal(health.status,200)
  assert.equal((await health.json()).status,'ok')
  const response=await fetch(root)
  assert.equal(response.status,200)
  const html=await response.text()
  for (const id of ['local','online','rematch','game','roulette','pressure']) assert.ok(html.includes('id="'+id+'"'))
  assert.equal((await fetch(root+'/.env')).status,404)
  const daily=root+'/api/daily'
  const day=Math.floor(Date.now()/86400000)
  const generator=html.slice(html.indexOf('const dailyBank='),html.indexOf('function home20('))
  const route=new Function(generator+';return puzzle20')()(day).path
  const submit=score=>fetch(daily,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(score)})
  const entry={id:'a'.repeat(32),name:'Tester',moves:6,hints:1,route,day}
  for(const bad of [{moves:5},{day:day-1},{route:[]},{name:'<em>'},{hints:-1}]){
    assert.equal((await submit({...entry,...bad})).status,400)
  }
  await submit(entry)
  await submit(entry)
  await submit({...entry,id:'b'.repeat(32),name:'Second',hints:0,moves:8})
  await submit({...entry,id:'c'.repeat(32),name:'Third',hints:0,moves:8})
  const board=await (await fetch(daily)).json()
  assert.equal(board.total,3)
  assert.deepEqual(board.rows.map(r=>r.rank),[1,1,3])
  assert.deepEqual(board.rows[2],{name:'Tester',moves:6,hints:1,rank:3})
})

test('Daily Links has a single six-tile solution for every day in a year',()=>{
  const html=readFileSync('site/index.html','utf8')
  const bank=html.slice(html.indexOf('const dailyBank='),html.indexOf('function home20('))
  const puzzle=new Function(bank+';return puzzle20')()
  for(let day=21000;day<21365;day++){
    const {tiles,start,end,path}=puzzle(day)
    assert.equal(new Set(tiles).size,9)
    assert.deepEqual(tiles,puzzle(day).tiles)
    const solutions=[]
    function search(letter,route){
      if(route.length===6){
        if(letter===end)solutions.push(route)
        return
      }
      for(const tile of tiles)if(tile.startsWith(letter)&&!route.includes(tile)){
        search(tile.at(-1).normalize('NFD')[0].toUpperCase(),[...route,tile])
      }
    }
    search(start,[])
    assert.deepEqual(solutions,[path])
  }
})
test('Football autocorrect accepts only a unique single edit',()=>{
  const html=readFileSync('site/index.html','utf8')
  const code=html.slice(html.indexOf('function oneFootballEdit('),html.indexOf("$('form').onsubmit="))
  const check=new Function(code+';return footballKey')()
  const original='OLEKSANDRZINCHENKO'
  const names=new Set([original,'RONALDO','RIVALDO','MESSI','KANTE','HAALAND','HAALEND'])
  for(const typo of ['OLEKSANDERZINCHENKO','OLEKSANDZINCHENKO','OLEKSANDRZINCHENKOX','OLEKSANDRZINCHENK','OLEKSANDRZINCHNEKO','OLEKSANDRZINCHENKA']){
    assert.equal(check(typo,names),original)
  }
  for(const input of ['HAALAND','HAALIND','MESS','KANTER','RANDOM','OLEKSANDERZINCHENKA']){
    assert.equal(check(input,names),input)
  }
})
