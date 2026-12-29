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

test('Win coins grow with streaks, promotions pay once, mastery counts own listed answers',()=>{
  const h=readFileSync('site/index.html','utf8')
  const src=h.slice(h.indexOf('const ranks29='),h.indexOf('function progressPanel29'))
  const {award,coins,season}=new Function('chain','rules','live','count24',src+
    ';return {award:progress29,coins:winCoins29,season:season29}')(
    [{cat:0,by:0,id:'A'},{cat:0,by:1,id:'B'},{cat:0,by:0}],{ranked:1},true,String)
  assert.deepEqual([1,2,3,11,30].map(coins),[5,7,9,25,25])
  const s={coins:0,owned:[],mastery:{0:24},run:1}
  season(s).points=75
  award(s,0,true)
  assert.equal(s.coins,25)
  assert.equal(s.mastery[0],25)
  assert.deepEqual(s.owned,[6])
  award(s,0,false)
  assert.equal(s.coins,25)
  assert.equal(s.season.points,90)
  award(s,0,true)
  assert.equal(s.coins,30)
  s.season.month='2000-01'
  assert.equal(season(s).points,0)
})

test('Rivalries compare elimination order and skip teammates and anonymous guests',()=>{
  const h=readFileSync('site/index.html','utf8')
  const src=h.slice(h.indexOf('function rivalResults29'),h.indexOf('let incoming26'))
  const stats=new Function('teams','me',`
    const players=['A','B','C','D','Guest'], roster24=players.map(id=>({id:id==='Guest'?'':id}))
    const profile=true, live=true, winner=2, placements29=[3,4,0,1], contacts={}
    const teams29=()=>teams, won29=i=>i%2===0, rival24=id=>contacts[id]??={}
    ${src}
    rivalResults29(me,roster24[me]);return contacts`)
  assert.deepEqual(stats(false,0),{B:{w:0,l:1},C:{w:0,l:1},D:{w:1,l:0}})
  assert.deepEqual(stats(true,0),{B:{w:1,l:0},D:{w:1,l:0}})
  assert.deepEqual(stats(true,1),{A:{w:0,l:1},C:{w:0,l:1}})
})

test('Century Club unlocks once at 100 shared links, including saved best chains',()=>{
  const h=readFileSync('site/index.html','utf8')
  const src=h.slice(h.indexOf('const centuryGoal='),h.indexOf('function line24('))
  const create=new Function('s',`
    const club=()=>s,roundStart24=123,persist20=()=>{}
    ${src}
    return unlockCentury`)
  const s={longest:55,coins:12,badges:[2,6]}
  const check=create(s)
  check(99)
  assert.equal(s.coins,12)
  check(100)
  assert.equal(s.centuryRound,123)
  assert.deepEqual(s.badges,[2,6,7])
  check(100);check(101);create(s)(200)
  assert.equal(s.coins,17)
  const veteran={longest:100,coins:0,badges:[]}
  create(veteran)()
  assert.deepEqual(veteran.badges,[7])
  assert.equal(veteran.coins,5)
})

test('Even boosted Revive is absent until a connected player is eliminated',()=>{
  const h=readFileSync('site/index.html','utf8')
  const src=h.slice(h.indexOf('function revivable()'),h.indexOf('function matchesEdge('))
  const spin=new Function('out','wheel',`
    const players=['A','B','C'],live=true,teams29=()=>false,remaining=()=>out.filter(x=>!x).length
    const guests=[{seat:1,c:{open:true}},{seat:2,c:{open:false}}],ghosts29=[8],rules={wheel,rounds:1}
    const lives=players.map(()=>({hp:0})),randomIndex=()=>0
    let roundKeys,roundsLeft,eventText,spin=-1,luckCooldown,boost,roundSeats,swapLeft,cycleSeats,placements29=[1]
    ${src}
    applySpin()
    return [roundKeys,spin,revivable()]
  `)
  assert.deepEqual(spin([null,null,null],[8,0]),[[0],0,[]])
  assert.deepEqual(spin([null,null,null],[8]),[[],-1,[]])
  assert.deepEqual(spin([null,'Left game','Time expired'],[8]),[[],-1,[]])
  assert.deepEqual(spin([null,'Time expired',null],[8]),[[8,8],8,[]])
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
