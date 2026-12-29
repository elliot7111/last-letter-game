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

test('Daily leaderboard filters stale and invalid scores and shares tied ranks',()=>{
  const html=readFileSync('site/index.html','utf8')
  const code=html.slice(html.indexOf('function safeScore24'),html.indexOf('function rememberScores24'))
  const rank=new Function('const todayIndex=()=>23;'+code+';return ranks24')()
  const entry={day:23,moves:6,hints:1}
  const rows=rank([entry,{...entry,day:22},{...entry,moves:5},{...entry,hints:-1},
    {...entry,hints:0,moves:8},{...entry,hints:0,moves:8}])
  assert.deepEqual(rows.map(x=>x.rank),[1,1,3])
  assert.equal(rows[2].moves,6)
})

test('Category changes stay within the pool and exclude the current category',()=>{
  const html=readFileSync('site/index.html','utf8')
  const code=html.slice(html.indexOf('const allCategories27='),html.indexOf('function pick27('))
  const options=new Function('rules','category','categories',code+';return [other27(),other27(true)]')
  assert.deepEqual(options({pool:[1,3,7]},1),[[3,7],[3]])
  assert.deepEqual(options({pool:[4]},4),[[],[]])
  assert.deepEqual(options({pool:[0,1]},1),[[0],[]])
  assert.deepEqual(options({},0,['a','b','c']),[[1,2],[]])
})

test('Surnames identify the same person without creating extra guesses for bands',()=>{
  const html=readFileSync('site/index.html','utf8')
  const code=html.slice(html.indexOf('let artistFirstNames27'),html.indexOf('function choose(i){'))
  const add=new Function('cat','database','spellings','lookup','catalog',code+';surnameAliases27(cat)')
  const lookup=s=>s.toUpperCase().replace(/[^A-Z]/g,'')
  for(const [cat,full,short] of [[0,'Oleksandr Zinchenko','Zinchenko'],[1,'Robert Downey Jr.','Downey'],
    [1,'Vanessa Kirby','Kirby'],[6,'Taylor Swift','Swift'],[7,'Kendrick Lamar','Lamar']]){
    const names=cat>=6?[full,'Imagine Dragons','Wu-Tang Clan']:[full]
    const db=new Map(names.map(n=>[lookup(n),lookup(n)]))
    add(cat,db,new Map(names.map(n=>[lookup(n),n])),lookup,[[],['Vanessa Kirby']])
    assert.equal(db.get(lookup(short)),lookup(full))
    assert(!db.has('DRAGONS')&&!db.has('CLAN'))
  }
})
