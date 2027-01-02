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
test('Autocorrect accepts a unique single edit across categories and preserves football checks',()=>{
  const html=readFileSync('site/index.html','utf8')
  const code=html.slice(html.indexOf('function linkArtistSpellings('),html.indexOf("$('form').onsubmit="))
  const {check,link}=new Function(code+';return {check:answerKey,link:linkArtistSpellings}')()
  const original='OLEKSANDRZINCHENKO'
  const names=new Map([original,'RONALDO','RIVALDO','MESSI','KANTE','HAALAND','HAALEND','RIHANNA','ARGENTINA','FRANCE','HALFLIFE2','AAPROCKY','СТОКГОЛЬМ'].map(k=>[k,k]))
  names.set('ARGENTYNA','ARGENTINA')
  const labels=new Map([['AAPROCKY','A$AP Rocky']])
  link(names,labels,s=>s.toUpperCase().replace(/[^A-Z]/g,''))
  assert.equal(names.get('ASAPROCKY'),'AAPROCKY')
  assert.equal(labels.get('ASAPROCKY'),'A$AP Rocky')
  assert.equal(check('RIHANA',names),'RIHANNA')
  const songs=new Map([['MENTAL','MENTAL']])
  assert.equal(check('RENTAL',songs,true),'RENTAL')
  assert.equal(check('RENTAL',songs),'RENTAL')
  assert.equal(check('MENTOR',songs,true),'MENTOR')
  assert.equal(check('MENTAS',songs,true),'MENTAS')
  assert.equal(check('MINTAL',songs,true),'MINTAL')
  assert.equal(check('METNAL',songs,true),'MENTAL')
  assert.equal(check('MENTL',songs,true),'MENTL')
  assert.equal(check('MENTTAL',songs,true),'MENTAL')
  songs.set('RIVERS','RIVERS')
  assert.equal(check('RIKERS',songs,true),'RIKERS')
  songs.set('RIKERS','RIKERS')
  assert.equal(check('RIKERS',songs,true),'RIKERS')
  assert.equal(check('RIVERS',songs,true),'RIVERS')
  songs.set('RIVERSIDE','RIVERSIDE')
  assert.equal(check('RIKERSIDE',songs,true),'RIKERSIDE')
  songs.set('BOHEMIANRHAPSODY','BOHEMIANRHAPSODY')
  assert.equal(check('BOHEMAINRHAPSODY',songs,true),'BOHEMIANRHAPSODY')
  songs.set('THRILLER','THRILLER')
  assert.equal(check('THRILER',songs,true),'THRILLER')
  songs.set('RENTAL','JUICEWRLD')
  assert.equal(check('RENTAL',songs,true),'RENTAL')
  assert.equal(check('MENTAL',songs,true),'MENTAL')
  assert.equal(check('ARGENTNA',names),'ARGENTINA')
  assert.equal(check('FRNCE',names),'FRANCE')
  assert.equal(check('СТОКГОЛМ',names),'СТОКГОЛЬМ')
  assert.equal(check('HALFLIFE3',names),'HALFLIFE3')
  assert.equal(check('HALFLIE2',names),'HALFLIFE2')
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
  const told=[]
  const {award,coins,season}=new Function('chain','rules','live','count24','unlocked62','categories',src+
    ';return {award:progress29,coins:winCoins29,season:season29}')(
    [{cat:0,by:0,id:'A'},{cat:0,by:1,id:'B'},{cat:0,by:0}],{ranked:1},true,String,(...x)=>told.push(x.slice(0,2)),['Footballers'])
  assert.deepEqual([1,2,3,11,30].map(coins),[5,7,9,25,25])
  const s={coins:0,owned:[],mastery:{0:24},run:1}
  season(s).points=75
  award(s,0,true)
  assert.equal(s.coins,25)
  assert.equal(s.mastery[0],25)
  assert.deepEqual(s.owned,[6])
  assert.deepEqual(told,[['Title unlocked','Football Master']])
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
  const src=h.slice(h.indexOf('function rivalPair33'),h.indexOf('function bonus33'))+
    h.slice(h.indexOf('function rivalResults29'),h.indexOf('let incoming26'))
  const stats=new Function('teams','me',`
    const players=['A','B','C','D','Guest'], roster24=players.map(id=>({id:id==='Guest'?'':id}))
    const profile=true, live=true, mode=4, winner=2, placements29=[3,4,0,1], contacts={}
    const teams29=()=>teams, sides63=()=>null, mate63=(a,b)=>teams&&a%2===b%2, won29=i=>i%2===0, rival24=id=>contacts[id]??={}
    ${src}
    rivalResults29(me,roster24[me]);return contacts`)
  assert.deepEqual(stats(false,0),{B:{w:0,l:1},C:{w:0,l:1},D:{w:1,l:0}})
  assert.deepEqual(stats(true,0),{B:{w:1,l:0},D:{w:1,l:0}})
  assert.deepEqual(stats(true,1),{A:{w:0,l:1},C:{w:0,l:1}})
})

test('Permanent levels, milestone payouts, Prestige and replayed online state',()=>{
  const h=readFileSync('site/index.html','utf8')
  const src=h.slice(h.indexOf('const xpStep32='),h.indexOf('function xpCard32'))
  const {level,add,match,chain}=new Function(src+
    ';return {level:level32,add:addXP32,match:matchXP32,chain:chainXP32}')()
  const s={coins:0}
  assert.equal(level(s).title,'Rookie')
  assert.equal(add(s,249),0)
  assert.equal(add(s,501),75)
  assert.equal(level(s).level,4)
  for(const [n,title] of [[10,'Apprentice'],[20,'Challenger'],[30,'Veteran'],[40,'Elite'],[50,'Master'],
    [70,'Grandmaster'],[90,'Legend'],[100,'Immortal']])assert.equal(level({xp:(n-1)*250}).title,title)
  s.xp=24999
  assert.equal(add(s,1),100)
  assert.equal(level(s).prestige,1)
  const entries=Array.from({length:100},(_,i)=>({by:i%2}))
  assert.equal(chain(s,123,entries.slice(0,99),1),245)
  assert.equal(chain(s,123,entries,1),205)
  assert.equal(chain(JSON.parse(JSON.stringify(s)),123,entries,1),0)
  assert.equal(chain(s,124,entries,1),450)
  assert.equal(match(50,true,3,1,true).total,635)
  assert.equal(match(0,false,0,0,false).total,15)
})

test('Level rewards pay the largest milestone once, including jumps and Prestige',()=>{
 const {add,pay,kind}=new Function(partySection('const xpStep32=', 'function xpCard32(')+
  'return {add:addXP32,pay:payout67,kind:milestone67}')()
 for(const [n,amount] of [[1,0],[2,25],[5,50],[10,100],[25,250],[50,500],[75,750],[100,1000],[101,100],[125,100]]){
  assert.equal(pay(n),amount)
 }
 const s={coins:3,xp:3*250}
 assert.equal(add(s,7*250),275)
 assert.equal(s.coins,278)
 assert.equal(kind(3,10),'milestone')
 assert.equal(kind(23,25),'jackpot')
 assert.equal(kind(99,100),'milestone')
 assert.equal(kind(1,2),'level')
})
test('Existing profiles receive only the difference once, even after save and reload',()=>{
 const {add,catchUp}=new Function(partySection('const xpStep32=', 'function xpCard32(')+
  'return {add:addXP32,catchUp:catchUp67}')()
 for(const [step,extra] of [[0,0],[1,15],[9,235],[99,4685],[101,4865]]){
  const s={xp:step*250+240,coins:7}
  assert.equal(catchUp(s),extra)
  assert.equal(s.coins,7+extra)
  const restored=JSON.parse(JSON.stringify(s))
  const earned=add(restored,10)
  assert.equal(catchUp(restored),0)
  assert.equal(restored.coins,7+extra+earned)
 }
})
test('Cosmetics require funds and cannot be purchased twice',()=>{
  const h=readFileSync('site/index.html','utf8')
  const src=h.slice(h.indexOf('const shop32='),h.indexOf('function shopFace32'))
  const {shop,buy}=new Function(src+';return {shop:shop32,buy:buy32}')()
  for(const [group,[,items]] of shop.entries())for(const [i,[name,cost]] of items.entries()){
    if(!cost)continue
    const s={coins:cost-1}
    assert.equal(buy(s,group,i),false)
    s.coins=cost*2
    assert(buy(s,group,i))
    assert.equal(buy(s,group,i),false)
    assert.deepEqual(s,{coins:cost,collection:[name]})
  }
})

test('Century Club unlocks once at 100 shared links, including saved best chains',()=>{
  const h=readFileSync('site/index.html','utf8')
  const src=h.slice(h.indexOf('const centuryGoal='),h.indexOf('function line24('))
  const told=[]
  const create=(...a)=>new Function('s','told',`
    const club=()=>s,roundStart24=123,persist20=()=>{},unlocked62=(...x)=>told.push(x.slice(0,2))
    ${src}
    return unlockCentury`)(...a,told)
  const s={longest:55,coins:12,badges:[2,6]}
  const check=create(s)
  check(99)
  assert.equal(s.coins,12)
  check(100)
  assert.equal(s.centuryRound,123)
  assert.deepEqual(s.badges,[2,6,7])
  check(100);check(101);create(s)(200)
  assert.equal(s.coins,17)
  // One notification, not one per answer.
  assert.deepEqual(told,[['Achievement unlocked','Century Club']])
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
const partySource=readFileSync('site/index.html','utf8')
function partySection(from,to){
 const start=partySource.indexOf(from),end=partySource.indexOf(to,start)
 assert.ok(start>=0&&end>start)
 return partySource.slice(start,end)
}
test('Leaving retires the tab before cleanup and only signs off once',()=>{
 const run=new Function(`
 let visible55=true,epoch55=1,friends55={},activity55='online',tab55='old'
 const events=[],signed55=()=>({}),token24=()=>'fresh'
 const rpc55=async(s,action)=>events.push([action,tab55])
 const stopWatching55=()=>events.push(['cleanup',tab55]),closeStudio55=()=>{},closeDoor65=()=>{},stopAsking65=()=>{}
 ${partySection('function leave55(', 'function pulse55(')}
 leave55();leave55()
 return events
 `)
 assert.deepEqual(run(),[['leave','old'],['cleanup','fresh']])
})
test('Friends refreshes quickly without overlapping presence requests',()=>{
 const poll=new Function('now','list','pendingPulse55',`
 const visible55=true,signed55=()=>true,document={hidden:false},$=()=>list,
 performance={now:()=>now},lastPulse55=0,asking65=null,door65=null,doorWait65=Infinity
 let sent=false
 const pulse55=force=>sent=force
 ${partySection('function pollPresence55(', 'setInterval(pollPresence55')}
 pollPresence55()
 return sent
 `)
 assert.equal(poll(3000,true,0),true)
 assert.equal(poll(3000,false,0),false)
 assert.equal(poll(6000,false,0),true)
 assert.equal(poll(6000,true,1),false)
})
test('Spectator boards omit private fields and hide the chain during Lights Out',()=>{
 const snapshot=new Function('spin',`
 const modes=[['Classic']],mode=0,categories=['Songs'],category=0,turn=0,ended=false,review=null,deadline=0,requiredLetter='R',opening=false,wheelPending=false,
 party33={role:'secret'},players=['Player'],lives=[{hp:2,hand:'secret'}],out=[null],chain=[{name:'Rental',proof:'secret'}]
 ${partySection('function publicBoard55(', 'function crowd55(')}
 return publicBoard55()
 `)
 assert.ok(!JSON.stringify(snapshot(-1)).includes('secret'))
 assert.deepEqual(snapshot(-1).answers,['Rental'])
 assert.equal(snapshot(-1).letter,'R')
 assert.deepEqual(snapshot(14).answers,[])
 assert.equal(snapshot(14).letter,'')
})
test('Lobby invitations check seats, current members and pending invites',()=>{
 const reason=new Function('open','roster24','count','sent55',`
 const inRoom25=()=>open,lobbyNames24={length:count},roomCode='room'
 ${partySection('function inviteReason55(', 'function friendRow55(')}
 return inviteReason55('friend')
 `)
 assert.equal(reason(false,[],1),'Room closed')
 assert.equal(reason(true,[{id:'friend'}],2),'In lobby')
 assert.equal(reason(true,[],8),'Full')
 assert.equal(reason(true,[],2,new Map([['roomfriend',Date.now()+60000]])),'Invited')
 assert.equal(reason(true,[],2,new Map([['roomfriend',0]])),'')
})
test('Custom titles are validated and only server labels appear in player tags',()=>{
 const api=new Function(`
 ${partySection('function validTitle53(', 'let display53=')}
 const effects53={gold:'Gold',nova:'Starlight'},display53={labels:{}},roster24=[{id:'one',title:0,custom53:'forged'}]
 const safeXP32=()=>({rank:0,lvl:1,frame:0}),ranks29=['Bronze'],frames32=[[1,'','']]
 const rarity39=()=>'',prices24=[],titles24=['']
 ${partySection('function titleHTML59(', 'const name59=')}
 return {validTitle53,render:label=>{display53.labels.one={text:label,effect:'nova'};return title59(0)+tag24(0)}}
 `)()
 assert.equal(api.validTitle53('Sky the Great'),true)
 assert.equal(api.validTitle53('A'.repeat(32)),true)
 for(const bad of ['A'.repeat(33),'<b>Title</b>','X','\nName',null,'   '])assert.equal(api.validTitle53(bad),false)
 assert.doesNotMatch(api.render(null),/forged|custom53/)
 assert.doesNotMatch(api.render('<img src=x>'),/<img/)
 assert.match(api.render('Sky & Stars'),/Sky &amp; Stars/)
})
test('Wagers require current consent and settle once per match',()=>{
 const settle=new Function('accepted33','won',`
 const s={coins:100},club=()=>s,live=true,party33={stake:10,offer:'new'},offer33={amount:10},roundStart24=123,players=[0,1,2],persist20=()=>{}
 ${partySection('function stake33()', 'const classicRules=')}
 stake33();stake33();payout33(s,won);payout33(s,won);return s.coins`)
 assert.equal(settle('old',true),100)
 assert.equal(settle('new',false),90)
 assert.equal(settle('new',true),120)
})
test('Quests reset daily and on Mondays, pass progress lasts the season',()=>{
 const reset=new Function('s','day','season',`const seasonKey29=()=>season===1?'2027-01':'2027-02',titles24=[]
 ${partySection('const themes38=', 'function quests33(')}
 return questState33(s,day)`)
 const s={coins:0,owned:[]}
 reset(s,2,1).xp=500
 s.day33.wins=2;s.week33.games=5
 assert.equal(reset(s,3,1).xp,500)
 assert.equal(s.day33.wins,undefined)
 assert.equal(s.week33.games,5)
 assert.equal(reset(s,4,1).xp,500)
 assert.equal(s.week33.games,undefined)
 assert.equal(reset(s,32,2).xp,0)
})
test('Pass countdown follows UTC month ends including leap years and December',()=>{
 const left=new Function('now',partySection('function passTime36(', 'function seasonScreen35(')+'return passTime36(now)')
 assert.equal(left(new Date('2028-02-01T00:00:00Z')),'Ends in 29d 0h 0m')
 assert.equal(left(new Date('2027-12-30T21:44:00Z')),'Ends in 1d 2h 16m')
 assert.equal(left(new Date('2027-12-31T23:59:59Z')),'Ends in 0d 0h 1m')
 assert.equal(left(new Date('2028-01-01T00:00:00Z')),'Ends in 31d 0h 0m')
})
test('Monthly passes grant only earned tiers and never settle twice',()=>{
 const api=new Function(`
 ${partySection('const passGifts33=', 'function quests33(')}
 let month
 const seasonKey29=()=>month,titles24=['',...passTitles33,...themes38.map(t=>t.title)]
 return {themes:themes38,settle:(s,m)=>{month=m;rollover38(s)},claim:s=>pay38(s,s.pass33)}
 `)()
 assert.equal(api.themes.length,12)
 assert.equal(new Set(api.themes.flatMap(t=>Object.values(t.gifts))).size,72)
 const s={coins:0,owned:[]}
 api.settle(s,'2027-01')
 s.pass33.xp=550
 assert.equal(api.claim(s),5)
 assert.equal(s.coins,40)
 s.pass33.xp=1099
 api.settle(s,'2027-03')
 assert.equal(s.coins,80)
 assert.equal(s.lastPass38.count,5)
 assert.deepEqual(s.collection,[api.themes[0].gifts[5],api.themes[0].title])
 assert.equal(s.owned.length,1)
 assert.equal(s.pass33.xp,0)
 api.settle(s,'2027-03')
 assert.equal(s.coins,80)
 s.pass33.xp=5000
 api.settle(s,'2027-04')
 assert.equal(s.coins,320)
 assert.equal(s.collection.length,8)
 const prior={coins:10,owned:[],pass33:{id:'2026-12',xp:1050,claimed:4}}
 api.settle(prior,'2027-01')
 assert.deepEqual(prior.collection,['Comet trail','Trailblazer'])
 assert.equal(prior.coins,50)
 const active={coins:40,owned:[],collection:['Comet trail'],pass33:{id:'2027-01',xp:600,claimed:5}}
 api.settle(active,'2027-01')
 assert.deepEqual(active.collection,['Comet trail',api.themes[0].gifts[5]])
 assert.equal(api.claim(active),1)
 assert.equal(active.coins,50)
})
test('Playlist awards one point per opponent outlasted, preserving ties across games',()=>{
 const score=new Function(partySection('function score39(', 'function nextPlaylist39(')+'return score39')()
 const p={order:[0,1,2,3],points:[0,0,0,0]}
 score(p,[1,3,2,0])
 assert.deepEqual(p.points,[0,3,1,2])
 score(p,[0,2,3,1])
 assert.deepEqual(p.points,[3,3,3,3])
 score(p,[3,0,1,2])
 assert.deepEqual(p.points,[5,4,3,6])
 assert.deepEqual(p.order,[3,0,1,2])
})
test('Survival keeps the team together and speeds up as milestones are reached',()=>{
 const testRun=new Function(`
 let lives=[{hp:3},{hp:3},{hp:3}],turn=0,eventText='',ended=false
 const players=['A','B','C'],clearClock=()=>{},expireEffect=()=>{},beginTurn=()=>{},advanceSeat=()=>turn+1,coopEnd39=()=>{ended=true}
 ${partySection('function coopLoss39(', 'let party33=')}
 return {lives,loss:()=>coopLoss39(turn,true,'Timeout'),over:()=>ended,time:coopSeconds39}`)()
 assert.deepEqual([0,25,26,50,75,99].map(testRun.time),[40,40,20,15,10,10])
 testRun.loss();testRun.loss()
 assert.equal(testRun.over(),false)
 assert.ok(testRun.lives.every(l=>l.hp===1))
 testRun.loss()
 assert.equal(testRun.over(),true)
})
test('Featured deals rotate daily and stale prices cannot charge players',()=>{
 const api=new Function(`
 let day=1000
 const todayIndex=()=>day
 ${partySection('const effectsList39=', 'function rarityTag39(')}
 ${partySection('function offerList39(', 'function buyEffect39(')}
 ${partySection('const shop32=', 'function shopFace32(')}
 ${partySection("shop32[0][1].push(['My photo'", 'let faces=')}
 return {deals:offerList39,buy:buy32,price:price39,tomorrow:()=>++day,rarity:rarity39,walls:shop32[0][1]}`)()
 assert.equal(api.rarity(999),'Legendary')
 assert.equal(api.rarity(1000),'Celestial')
 assert.equal(api.rarity(5000),'Celestial')
 assert.equal(api.rarity(0,true),'Mythic')
 const photo=api.walls.findIndex(x=>x[2]==='photo')
 assert.equal(api.walls[photo][1],3000)
 assert.ok(api.walls.every(([,cost],i)=>i===photo||cost<3000))
 const wallet={coins:2999}
 assert.equal(api.buy(wallet,0,photo,3000),false)
 wallet.coins=3200
 assert.equal(api.buy(wallet,0,photo,1000),false)
 assert.equal(api.buy(wallet,0,photo,3000),true)
 wallet.coins+=3000
 assert.equal(api.buy(wallet,0,photo,3000),false)
 assert.equal(wallet.coins,3200)
 for(let i=1000;i<1100;i++)assert.equal(api.price('My photo',3000,i),3000)
 let d=api.deals(1000)
 assert.equal(new Set(d.map(x=>x.name)).size,3)
 assert.notDeepEqual(d,api.deals(1001))
 for(let i=0;i<50&&!d.some(x=>x.k<9);i++)d=api.deals(api.tomorrow())
 const x=d.find(x=>x.k<9)
 const price=api.price(x.name,x.price),s={coins:5000}
 assert.equal(price,Math.floor(x.price*.75))
 assert(api.buy(s,x.k,x.j,price))
 assert.equal(s.coins,5000-price)
 assert.equal(api.buy(s,x.k,x.j,price),false)
 api.tomorrow()
 assert.equal(api.buy({coins:5000},x.k,x.j,price),false)
})
test('Complete seasonal sets unlock exactly one collector title, including past sets',()=>{
 const api=new Function(`
 ${partySection('const themes38=', 'function pay38(')}
 const titles24=['',...themes38.map(t=>t.name+' collector')],owns32=(s,name)=>s.collection.includes(name)
 ${partySection('function completeSets39(', 'function collections39(')}
 return {complete:completeSets39,items:Object.values(themes38[0].gifts)}`)()
 const s={coins:0,collection:api.items.slice(0,5),owned:[]}
 api.complete(s);assert.deepEqual(s.owned,[])
 s.collection.push(api.items[5])
 api.complete(s);api.complete(s)
 assert.deepEqual(s.owned,[1])
 assert.equal(s.coins,0)
})

test('Song aliases share identities, respect prior credits and support artist-qualified guesses',()=>{
 const songs=new Function(`
 ${partySection('const clean=', '\n')}
 ${partySection('function songKey(s)', '\n')}
 const foreign=/[^\\x00-\\x7F]/,nativeKey=clean
 const database=new Map([['CAKE','CAKE'],['STANDBYME','STANDBYME']]),spellings=new Map()
 const credits=k=>k==='CAKE'?['Melanie Martinez']:[]
 ${partySection('const vaultTitles42=', 'const sources=[')}
 includeSongs42()
 return {unreleasedSong46,sharedSong42,database,songInput42,songChoice42,vaultDefaults42}
 `)()
 const {database,songInput42,songChoice42,vaultDefaults42}=songs
 assert.equal(database.get('CAKE'),'CAKE')
 assert.equal(songInput42('Stand By Me'),undefined)
 assert.equal(songInput42('Cake by Someone Else'),undefined)
 assert.notEqual(songInput42('Cake by Juice WRLD').id,'CAKE')
 assert.ok(songs.sharedSong42('FLAVOR','Juice WRLD',{key:'CAKE',artist:'Juice WRLD'}))
 assert.ok(songs.sharedSong42('CAKE','Juice WRLD',{key:'FLAVOR',artist:'Juice WRLD'}))
 assert.ok(!songs.sharedSong42('CAKE','Melanie Martinez',{key:'FLAVOR',artist:'Juice WRLD'}))
 for(const [key,alias,artist] of [
  ['RENTAL','CHACHING','Juice WRLD'],['RENTAL','YOUNGRICHJUNKIE','Juice WRLD'],
  ['CHALLENGER','IRONONME','Juice WRLD'],['MOLLY','NOTREAL','Playboi Carti'],
  ['SEEMEAGAIN','NEVERSEEMEAGAIN','Kanye West'],['SDPINTERLUDEEXTENDED','SDPEXTENDED','Travis Scott']
 ]){
  assert.equal(songChoice42(key,artist).id,songChoice42(alias,artist).id)
 }
 assert.equal(vaultDefaults42.get('THECURSE').credit,'Travis Scott')
 assert.equal(vaultDefaults42.get('NEWBODY').artist,'Kanye West')
 assert.equal(songInput42('New Body by Lil Uzi Vert').artist,'Lil Uzi Vert')
 assert.equal(songInput42('Shroom Clouds by ASAP Rocky').id,songInput42('Mushroom Clouds by A$AP Rocky').id)
 for(const [title,artist] of [
  ['Super Max','Drake'],['Mogul Mode','Future'],['Fantasize','Ariana Grande'],
  ['Heavenly Creatures','The Weeknd'],['Queen of Disaster','Lana Del Rey'],
  ['Chicago 1945','Michael Jackson'],['Dark Blue Tennessee','Taylor Swift']
 ]){
  const song=songInput42(title+' by '+artist)
  assert.equal(song.artist,artist)
  assert.equal(song.unreleased,true)
 }
 for(const title of ['Benji','Compromise','Personality Disorder','My Way Home Pt 2','911','Bad Boy']){
  assert.ok(songInput42(title+' by Juice WRLD'),title)
 }
 assert.equal(songInput42('Upper Echelon by Travis Scott').credit,'Travis Scott, T.I.')
 assert.equal(songInput42('SDP Interlude by Travis Scott').id,songInput42('SDP Extended by Travis Scott').id)
 assert.equal(songInput42('Autograph by Juice WRLD').id,songInput42('On My Line by Juice WRLD').id)
 for(const key of ['RIKERS','RENTAL','CHACHING']){
  const song=songChoice42(key,'Juice WRLD')
  assert.ok(songs.unreleasedSong46({cat:5,key,id:song.id,artist:song.credit}))
  assert.equal(songs.unreleasedSong46({cat:5,key,id:key,artist:'Another artist'}),false)
 }
 assert.equal(songChoice42('LUCIDDREAMS','Juice WRLD').unreleased,false)
 assert.equal(songChoice42('UPPERECHELON','Travis Scott').unreleased,false)
 assert.equal(songChoice42('CAKE','Juice WRLD').unreleased,true)
 assert.equal(songs.unreleasedSong46({cat:5,key:'CAKE',id:'CAKE',artist:'Melanie Martinez'}),false)
 assert.ok(database.has('RENTAL'))
 assert.equal(database.get('RENTAL'),database.get('CHACHING'))
})

test('The daily wheel pays the slice it lands on, once a day',()=>{
  const h=readFileSync('site/index.html','utf8')
  const src=h.slice(h.indexOf('const coinSlices56='),h.indexOf('function dailyWheel56'))
  const {slices,claim}=new Function(src+';return {slices:coinSlices56,claim:claimSpin56}')()
  assert.deepEqual([...new Set(slices)].sort((a,b)=>a-b),[10,20,50,75])
  slices.forEach((n,i)=>{
    const s={coins:5}
    assert.equal(claim(s,100,i),n)
    assert.equal(claim(s,100,i),0)
    assert.equal(s.coins,5+n)
    assert.equal(claim(s,101,i),n)
  })
  const s={coins:5}
  assert.equal(claim(s,100,slices.length),0)
  assert.deepEqual(s,{coins:5})
})

test('Ranked rewards first and second place, and everyone else loses points',()=>{
  const h=readFileSync('site/index.html','utf8')
  const src=h.slice(h.indexOf('const rankPoints29='),h.indexOf('const winCoins29='))
  const change=(count,winners,placements,mode=4,teams=false,sides=null)=>new Function('players','placements29','mode','teams29','won29','sides63','winner',
    src+';return players.map((_,i)=>rankChange29(i))')(Array(count).fill(''),placements,mode,()=>teams,i=>winners.includes(i),()=>sides,winners[0])
  assert.deepEqual(change(2,[0],[1]),[25,-10])
  assert.deepEqual(change(3,[2],[0,1]),[-10,10,25])
  assert.deepEqual(change(5,[1],[4,0,3,2]),[-10,25,10,-10,-10])
  assert.deepEqual(change(4,[0,2],[1,3],4,true),[25,-10,25,-10])
  assert.deepEqual(change(3,[0,1],[2],7),[25,25,-10])
  assert.deepEqual(change(3,[2],[],7),[-10,-10,25])
  // Teams: with three or more, the team that went out last is second. Someone who left the winning team gets nothing.
  assert.deepEqual(change(8,[0,1],[4,5,6,7,2,3],8,false,[0,0,1,1,2,2,3,3]),[25,25,10,10,-10,-10,-10,-10])
  assert.deepEqual(change(5,[0,2],[1,3,4],8,false,[0,1,0,1,1]),[25,-10,25,-10,-10])
  assert.deepEqual(change(6,[0],[2,3,4,5,1],8,false,[0,0,1,1,2,2]),[25,-10,-10,-10,10,10])
})

function lists57(){
  const html=readFileSync('site/index.html','utf8').replaceAll('\r\n','\n')
  const from=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)))
  const json=id=>JSON.parse(from('id="'+id+'">','</script>').slice(id.length+6))
  const more=json('more57')
  const code='let category=0,spellings,database;const categories=Array(12).fill(""),eligible=new Map()\n'+
    from('const clean=','\nlet spellings=')+'\n'+from('const foreign=','// Song title metadata')+
    from('const moreNames57=','for(const line of moreNames57[5]')+from('const oldKeys57=','function linkTranslations(')
  const load=new Function('$',code+`
    return (i,before=[])=>{
      category=i;spellings=new Map(before.map(n=>[lookup(n),n]));database=new Map([...spellings.keys()].map(k=>[k,k]))
      moreAnswers57(i)
      return {id:n=>database.get(lookup(n)),spellings,database,old:oldKeys57[i]}
    }`)(()=>({textContent:JSON.stringify(more)}))
  return {html,json,more,load,from}
}
test('Obvious answers are listed, best known first',()=>{
  const {load}=lists57()
  const obvious={
    0:['Eusébio','George Weah','Ferenc Puskás','Gerd Müller','Michel Platini','José Mourinho','Lev Yashin','Oliver Kahn','Roberto Carlos','Henrik Larsson','John Barnes'],
    2:['SpongeBob SquarePants','Futurama','300','1917','Rick and Morty','The Empire Strikes Back'],
    3:['Kosovo'],
    4:['Pristina','La Paz','Malabo','Mbabane'],
    6:['The Carpenters','Weeknd','Beatles','Igor Stravinsky'],
    8:['Human','Mammal','Red Fox','House Sparrow','Labrador Retriever','T. rex'],
    9:['Mecca','Frankfurt','Bruges','Aarhus','Saint-Tropez'],
    10:['Windows','BBC','ChatGPT','iPhone','IBM'],
    11:['Fallout','Age of Empires','Hearthstone','Halo','2048']
  }
  for(const [i,names] of Object.entries(obvious)){
    const list=load(+i)
    for(const name of names)assert.ok(list.id(name),name+' is missing')
  }
  const top=[...load(0).spellings.values()].slice(0,40)
  assert.ok(top.includes('Lionel Messi')&&top.includes('Cristiano Ronaldo'))
})
test('Two names for the same answer count once, different people stay apart',()=>{
  const {load}=lists57()
  const football=load(0,['Edson Arantes do Nascimento','Nobody In Particular'])
  assert.equal(football.id('Pelé'),football.id('Edson Arantes do Nascimento'))
  assert.deepEqual(football.old.get('PELE'),['EDSONARANTESDONASCIMENTO'])
  assert.equal(football.id('Nobody In Particular'),'NOBODYINPARTICULAR')
  assert.notEqual(football.id('Ronaldo'),football.id('Cristiano Ronaldo'))
  const cities=load(9,['Vienna','Vienne'])
  assert.notEqual(cities.id('Vienna'),cities.id('Vienne'))
  const artists=load(6,['The Weeknd'])
  assert.equal(artists.id('Weeknd'),artists.id('The Weeknd'))
})
test('The answer lists hold no sales notes, credits or sentences',()=>{
  const {html,json,more}=lists57()
  const catalog=json('catalog')
  const games=JSON.parse(html.split('const extraLists=')[1].split('\n')[0])[3]
  assert.deepEqual(games.filter(n=>/\bsales\)/i.test(n)),[])
  assert.deepEqual(catalog[1].filter(n=>/Academy Award|^Unknown$|^\(|\)$/.test(n)),[])
  assert.deepEqual(catalog[2].filter(n=>/\(film\)$|\[1\]$|\u200b/.test(n)),[])
  for(const [i,text] of Object.entries(more)){
    const mains=text.split('\n').map(line=>line.split('|')[0])
    assert.ok(mains.every(n=>n.trim()),'empty line in list '+i)
    if(i!=='5')assert.equal(new Set(mains).size,mains.length,'repeated answer in list '+i)
  }
})
test('Back undoes one step or pop-up at a time and asks before leaving a match',()=>{
  const {from}=lists57()
  // A small stand-in for the browser's history and the page's screens.
  const page=new Function(`
    const entries=[null];let at=0,heard,press,left=false
    const history={get state(){return entries[at]},
      pushState(state){entries.length=++at;entries.push(state)},
      go(n){at+=n;heard({state:entries[at]})}}
    const window={addEventListener(type,fn){if(type==='popstate')heard=fn;else press=fn}},setTimeout=()=>1,clearTimeout=()=>{},queueMicrotask=()=>{}
    class MutationObserver{observe(){}}
    const mode=0
    let step=0,ended=false,live=false,hosting=false,roomCode='',behind58=[],room=false
    const seen={welcome:true,setup:false,lobby:false,waiting:false,game:false},asked=[]
    const modal={open:false,close(){this.open=false}}
    const ask=title=>{asked.push(title);modal.open=true;behind58=[]}
    const home=()=>{for(const id in seen)seen[id]=id==='welcome';step=0}
    const inRoom25=()=>room,localSetup=()=>seen.setup,roomMenu25=()=>{seen.lobby=false;seen.welcome=true}
    const $=id=>{
      const name=id.slice(1)
      if(name==='proposed')return null
      if(name==='back')return {click(){step?step--:home()}}
      if(name==='homeLogo')return {click(){ask('Leave game?')}}
      return {get hidden(){return !seen[name]}}
    }
    ${from('let place58=','async function startWithAccount(')}
    return {seen,modal,asked,history,entries,show(change){change({set step(n){step=n},set behind(x){behind58=x},set room(x){room=x}});press({});syncBack58()},click(){press({})},
      back(){if(!at)return left=true;history.go.call(null,-1)},get depth(){return at},get step(){return step},get left(){return left}}
  `)()
  const {seen,modal}=page
  page.show(()=>{seen.welcome=false;seen.setup=true});page.show(s=>{s.step=1});page.show(s=>{s.step=2})
  assert.equal(page.depth,3)
  page.back();assert.equal(page.step,1)
  page.back();assert.equal(page.step,0);assert.equal(seen.setup,true)
  page.back();assert.equal(seen.welcome,true);assert.equal(page.depth,0)

  const opened=[]
  page.show(s=>{modal.open=true;s.behind=[]});page.show(s=>{s.behind=[{name:'player',open(){opened.push('player');modal.open=true}}]})
  assert.equal(page.depth,2)
  page.back();assert.deepEqual(opened,['player'])
  page.show(s=>{modal.open=false;s.behind=[]});assert.equal(page.depth,0)

  page.show(()=>{seen.welcome=false;seen.game=true});assert.equal(page.depth,5)
  page.back();assert.deepEqual(page.asked,['Leave game?']);assert.equal(seen.game,true)
  page.back();assert.equal(modal.open,false);assert.equal(seen.game,true)
  // Browsers ignore places added without a click, so none may be added by Back itself.
  assert.equal(page.entries.length,6);assert.equal(page.depth,3)
  page.click();assert.equal(page.depth,5)
  assert.equal(page.left,false)
})
test('Pop-ups remember the panel they came from',()=>{
  const {from}=lists57()
  const trail=new Function(from('function trail58(','modal.showModal=')+'return trail58')()
  const shop={name:'shop'},player={name:'player'}
  assert.deepEqual(trail([],player,null),[player])
  assert.deepEqual(trail([player],shop,null),[player,shop])
  assert.deepEqual(trail([player],shop,player),[])
  assert.deepEqual(trail([],shop,{name:'shop'}),[])
})
test('High scores are kept per length, mode and category and only go up',()=>{
  const {from}=lists57()
  const api=new Function(`let mode=12,baseCat=3,party33={};${from('const times59=','function randomIndex(')}
    return {key59,saveScore59,top59,set(m,playlist){mode=m;party33={playlist}},time(n){seconds59=n}}`)()
  const s={}
  assert.equal(api.key59(),'clock120:3')
  assert.deepEqual(api.saveScore59(s,api.key59(),0),{score:0,old:0,best:0,fresh:false})
  assert.deepEqual(api.saveScore59(s,api.key59(),8),{score:8,old:0,best:8,fresh:true})
  assert.deepEqual(api.saveScore59(s,api.key59(),8),{score:8,old:8,best:8,fresh:false})
  assert.deepEqual(api.saveScore59(s,api.key59(),5),{score:5,old:8,best:8,fresh:false})
  api.saveScore59(s,api.key59(11),12)
  assert.deepEqual(api.top59(s,'clock120'),[12,11])
  api.time(60);assert.equal(api.key59(),'clock60:3');assert.equal(api.top59(s,'clock60'),undefined)
  api.set(1);api.saveScore59(s,api.key59(),2)
  // Mode 1 must not pick up the scores of modes 10 and 11.
  api.set(10);api.saveScore59(s,api.key59(),30)
  assert.deepEqual(api.top59(s,'solo1'),[2,3])
  api.set(4,{index:0});assert.equal(api.key59(),'solo11:3')
})
test('The menu and the game can have their own background',()=>{
  const {from}=lists57()
  const api=new Function(from('let place59=','const placeNow59=')+'return {wallOf59,setWall59}')()
  const s={wall:4}
  assert.equal(api.wallOf59(s,'game'),4)
  api.setWall59(s,0,'game')
  assert.equal(api.wallOf59(s,'game'),0);assert.equal(api.wallOf59(s,'menu'),4)
  api.setWall59(s,7,'menu');assert.equal(api.wallOf59(s,'game'),0)
  api.setWall59(s,null,'game');assert.equal(api.wallOf59(s,'game'),7)
})
test('Every invite is heard once',()=>{
  const {from}=lists57()
  const isNew=new Function(from('const heardInvites59=','// Also checks while another tab')+'return newInvite59')()
  const a={id:'a',room:'1'},b={id:'b',room:'2'}
  assert.equal(isNew([a]),true);assert.equal(isNew([a]),false)
  assert.equal(isNew([a,b]),true);assert.equal(isNew([b]),false)
  assert.equal(isNew([{id:'b',room:'3'}]),true)
})
test('Friend requests reach the right player during a game',()=>{
  const {from}=lists57()
  const sent=[],heard=[]
  const relay=new Function('sent','heard',`
    const live=true,players=['A','B','C'],lobbyNames24=[],kinds=['ask','yes','no']
    // The first guest left, so the seat no longer matches the place in the list.
    const guests=[{seat:2,c:'C'}],roster24=[{id:'a'},{id:'b'},{id:'c'}]
    const trySend=(c,m)=>sent.push([c,m]),friendReceive=m=>heard.push(m)
    ${from('function relay24(','function friendReceive(')}
    return relay24`)(sent,heard)
  relay(0,{kind:'ask',to:2,target:'c'});relay(2,{kind:'yes',to:0,target:'a'})
  relay(0,{kind:'ask',to:2,target:'someone else'})
  assert.equal(sent.length,1);assert.equal(sent[0][0],'C');assert.equal(heard.length,1)
})
test('A picture of your own fills the whole frame in a game',()=>{
  const css=readFileSync('site/index.html','utf8')
  assert.ok(/#game #teams \.portrait \.avatar\{[^}]*width:100%;height:100%/.test(css))
  assert.ok(/\.customPhoto\{[^}]*object-fit:cover/.test(css))
})
test('A wager asks every player once and again after a change',()=>{
  const {from}=lists57()
  const news=new Function(from('function wagerNews60(','function clearWager60(')+'return wagerNews60')()
  const names=['A','B','C'],offer=(id,amount,yes=[],mine=false)=>({id,amount,yes,names,mine})
  assert.equal(news(null,null,false),'')
  assert.equal(news(null,offer('x',10),false),'new')
  assert.equal(news(offer('x',10),offer('y',25),false),'new')
  assert.equal(news(offer('x',10,[0],true),offer('y',10),false),'again')
  // Not now stays not now for the same amount.
  assert.equal(news(offer('x',10),offer('y',10),false),'')
  // While the card waits for an answer only its text changes.
  assert.equal(news(offer('x',10),offer('x',10,[1]),true),'same')
  assert.equal(news(offer('x',10,[0],true),offer('x',10,[0,1],true),false),'yes')
  assert.equal(news(offer('x',10,[0,1],true),offer('x',10,[0,1,2],true),false),'all')
  assert.equal(news(offer('x',10,[0,1,2],true),offer('x',10,[0,2],true),false),'no')
  assert.equal(news(offer('x',10,[0],true),null,false),'off')
})
test('The hover sound plays once per button and only for a moving mouse',()=>{
  const {from}=lists57()
  const page=new Function(`
    const on={},node={addEventListener(){}},document={addEventListener:(type,fn)=>{on[type]=fn},documentElement:node},window={}
    let played=0,time=0,muted=false,ctx={state:'running',currentTime:0}
    const performance={now:()=>time+=100}
    ${from("let hover60=null","document.addEventListener('pointermove'").replace('hoverTone60(ctx,ctx.currentTime)','played++')}
    return {over(el,x,y,more){on.pointerover({pointerType:'mouse',buttons:0,clientX:x,clientY:y,target:{closest:()=>el},...more})},
      get played(){return played},mute(v){muted=v},sleep(){ctx.state='suspended'}}`)()
  const button=(left,more)=>({isConnected:true,getBoundingClientRect:()=>({toJSON:()=>({left,top:0})}),...more})
  const a=button(0),b=button(50)
  page.over(a,1,1);assert.equal(page.played,1)
  page.over(a,2,1);assert.equal(page.played,1)
  page.over(b,51,1);assert.equal(page.played,2)
  page.over(null,90,1);assert.equal(page.played,2)
  // The page moved, not the mouse.
  page.over(a,90,1);assert.equal(page.played,2)
  // The same button drawn again.
  a.isConnected=false;page.over(button(0),4,1);assert.equal(page.played,2)
  page.over(button(100,{disabled:true}),101,1);assert.equal(page.played,2)
  page.over(b,52,1,{pointerType:'touch'});assert.equal(page.played,2)
  page.mute(true);page.over(b,53,1);assert.equal(page.played,2);page.mute(false)
  page.sleep();page.over(button(200),201,1);assert.equal(page.played,2)
})
test('Account feedback identifies missing or invalid fields before opening storage',()=>{
 const check=new Function(partySection('function accountInput66(', 'function account20(')+';return accountInput66')()
 assert.equal(check('','')[0],'user20')
 assert.equal(check('a!','12345678')[0],'user20')
 assert.equal(check('Åsa','')[0],'pass20')
 assert.match(check('Åsa','abc')[1],/8 characters/)
 assert.equal(check('Åsa-1','12345678'),undefined)
})
test('A personal frame is only for the player with that username',()=>{
  const {from}=lists57()
  const api=new Function(`
    let profile=null,live=false,room=false,anon=false
    const frames32=[[1,'Classic',''],[5,'Orbit','']],inRoom25=()=>room,$=()=>({checked:anon})
    const validId24=id=>typeof id==='string'&&/^[0-9a-f]{32}$/.test(id)
    frames32[61]=[1,'Test frame','','someone']
    frames32[62]=[1,'Flying Cash','','someone2']
    ${from('function mayWear61(','function xpCard32(')}
    return {mayWear61,guardFrame61,sign(p){profile=p},play(a,b){live=a;anon=b}}`)()
  const owner={handle:'SomeOne'},other={handle:'someone2'}
  assert.equal(api.mayWear61(owner,61),false)
  api.sign({club:owner});assert.equal(api.mayWear61(owner,61),true);assert.equal(api.mayWear61(other,61),false)
  // Playing as a guest must not give the owner away.
  api.play(true,true);assert.equal(api.mayWear61(owner,61),false);api.play(true,false);assert.equal(api.mayWear61(owner,61),true)
  api.sign({club:other});assert.equal(api.mayWear61(other,61),false)
  assert.equal(api.mayWear61(other,62),true)
  assert.equal(api.guardFrame61({id:'',frame:62}).frame,0)
  api.play(true,true);assert.equal(api.mayWear61(other,62),false);api.play(true,false)
  const part={handle:'some'}
  api.sign({club:part});assert.equal(api.mayWear61(part,61),false)
  api.sign({club:{}});assert.equal(api.mayWear61({},61),false)
  assert.equal(api.mayWear61(other,1),true)
  assert.equal(api.guardFrame61({id:'',frame:61}).frame,0)
  assert.equal(api.guardFrame61({id:'a'.repeat(32),frame:61}).frame,61)
  assert.equal(api.guardFrame61({id:'',frame:1}).frame,1)
})
test('A taken answer tells who gave it and under which name',()=>{
  const {from}=lists57()
  const say=new Function('players','clean',from('const sameTitle62=','let takenJob62')+'return takenText62')(['Ann','Bo'],x=>x.toUpperCase().replace(/[^A-Z]/g,''))
  assert.equal(say({by:1,name:'Norway'},'norway',0),'Bo played it')
  assert.equal(say({by:0,name:'Norway'},'Norway',0),'you played it')
  assert.equal(say({by:0,name:'Norway'},'Norway',-1),'Ann played it')
  assert.equal(say({by:1,name:'Netherlands'},'Holland',0),'Bo played Netherlands')
  assert.equal(say({by:1,name:'Home Alone'},'Home Alone 2',0,true),'Same film or series as Home Alone')
  assert.equal(say({by:1,name:'Room 7'},'Room 8',0),'Bo played Room 7')
})
test('A category is new until it has been played, and only in Chaos Wheel',()=>{
  const {from}=lists57()
  const fresh=new Function('at',`const {mode=1,ended=false,wheelPending=false,spin=-1,chain=[],category=0}=at
    ${from('function newCategory62(','let shown62')}return newCategory62()`)
  assert.equal(fresh({}),false)
  assert.equal(fresh({chain:[{cat:0}]}),false)
  assert.equal(fresh({chain:[{cat:3}]}),true)
  // The whole round after a category swap or a detour, so every player sees it once.
  assert.equal(fresh({spin:1,chain:[{cat:0}]}),true)
  assert.equal(fresh({spin:16,chain:[{cat:0}]}),true)
  assert.equal(fresh({spin:4,chain:[{cat:0}]}),false)
  assert.equal(fresh({chain:[{cat:3}],wheelPending:true}),false)
  assert.equal(fresh({chain:[{cat:3}],ended:true}),false)
  assert.equal(fresh({chain:[{cat:3}],mode:5}),false)
})
const teams65=()=>{
  const {from}=lists57(),source=from('const teamNames63=','// The team picker, for the lobby')
  return (n,sizes=2,seats=[])=>new Function('n','squads','seats',`
    let mode=8,live=true,hosting=true,roomCode='A',seat=0,turn=0,rules={squads65:squads},players=Array.from({length:n},(_,i)=>'P'+i),out=players.map(()=>null),party33={teams63:seats}
    const teams29=()=>false,randomIndex=k=>Math.floor(Math.random()*k),side29=i=>teamNames63[seats[i]],roster24=players,updateLobby=()=>{}
    let guests=players.slice(1).map(()=>({}))
    ${source}
    return {count:teamCount63,fit:fit65,settle:settle63,pick:pickTeam63,picks:picks63,next:rival63,up:onTurn65,crew:crew65,cap:missCap65,standing:standing65,out,set turn(i){turn=i},lobby(){live=false}}`)(n,sizes,seats)
}
test('Picked teams stay, everyone else fills the smallest team',()=>{
  const game=teams65()
  assert.deepEqual(game(4).settle([1,0,1,0],4),[1,0,1,0])
  assert.deepEqual(game(4).settle([1,-1,1,-1],4),[1,0,1,0])
  // Two teams by default. More only when every team can have two players.
  assert.deepEqual([3,5,6,7,8].map(n=>game(n,4).count(n)),[2,2,3,3,4]);assert.equal(game(8).count(8),2)
  for(const [n,k] of [[3,2],[4,2],[5,2],[6,3],[7,2],[7,3],[8,2],[8,3],[8,4]])for(let i=0;i<120;i++){
    const picks=Array.from({length:n},()=>Math.floor(Math.random()*6)-1),g=game(n,k),teams=g.settle(picks,n),size=Array(k).fill(0)
    for(const t of teams)size[t]++
    assert.ok(size.every(x=>x>0&&x<=Math.max(2,Math.ceil(n/k))),n+' players '+size)
    g.fit(picks).forEach((t,j)=>{if(t>=0)assert.equal(teams[j],t)})
  }
  // A full team and a team that doesn't exist are refused.
  const g=game(4);g.lobby();g.pick(0,1);g.pick(1,1);g.pick(2,1);g.pick(3,2)
  assert.deepEqual(g.picks(),[1,1,-1,-1])
  g.pick(0,-1);g.pick(2,1);assert.deepEqual(g.picks(),[-1,1,1,-1])
})
test('In Teams the whole team is up, and the turn goes from team to team',()=>{
  const g=teams65()(7,3,[0,1,2,0,1,2,0])
  const up=()=>[0,1,2,3,4,5,6].filter(g.up)
  assert.deepEqual(up(),[0,3,6]);assert.equal(g.cap(),5)
  assert.equal(g.next(0),1);assert.equal(g.next(6),1);assert.equal(g.next(4),2);assert.equal(g.next(5),0)
  // Someone who left is not up, and the rest of the team plays on.
  g.out[1]='Gave up';g.turn=4;assert.deepEqual(up(),[4]);assert.equal(g.cap(),3);assert.equal(g.next(0),4);assert.equal(g.standing(),3)
  // A team without players is passed over.
  g.out[4]='Team out';assert.equal(g.next(3),2);assert.equal(g.standing(),2);assert.deepEqual(g.crew(4),[])
  g.out[2]=g.out[5]='Team out';assert.equal(g.next(3),3);assert.equal(g.standing(),1)
})
test('Seasons are numbered per month from December 2026',()=>{
  const {from}=lists57()
  const season=new Function('seasonKey29',from('const month64=','function season29(')+'return season64')(()=>'2026-12')
  assert.equal(season(),'Season 1')
  assert.deepEqual(['2027-01','2027-02','2027-12','2028-01','2036-12'].map(id=>season(id)),['Season 2','Season 3','Season 13','Season 14','Season 121'])
  // Rewards from before the first season still say which month they are from.
  assert.equal(season('2026-11'),'November 2026')
})
test('Every city keeps its own country',()=>{
  const {from}=lists57(),h=readFileSync('site/index.html','utf8')
  const cities=JSON.parse(h.slice(h.indexOf('const extraLists=')+17,h.indexOf(']]',h.indexOf('const extraLists='))+2))[1]
  const {codes,pairs,names}=new Function(from('const regionNames=','const artMaps=')+from('const cityCodes65=','let cityLands65=')+'return {codes:cityCodes65,pairs:cityPairs65,names:regionNames}')()
  // The codes stand in the order of the list, so a new city goes at the end of both.
  assert.equal(codes.length,cities.length*2)
  const land=name=>codes.slice(cities.indexOf(name)*2,cities.indexOf(name)*2+2)
  assert.deepEqual(['Shanghai','Istanbul','Paris','Amsterdam','Marrakesh','Visby','Kiruna','Nuuk','Vatican City'].map(land),['cn','tr','fr','nl','ma','se','se','gl','va'])
  const known=codes.match(/../g).filter(c=>c!=='--')
  assert.ok(known.length>cities.length*.95);assert.ok(known.every(c=>names[c]))
  for(const [name,c] of Object.entries(pairs)){assert.ok(cities.includes(name)&&names[c],name);assert.notEqual(land(name),c)}
})
test('A lobby tells friends what it is, and nothing else counts as a lobby',()=>{
  const {from}=lists57()
  const door=new Function('lobbyNames24','mode','category','randomCategory',"const door65={code:'a1b2c3d4e5f60718293a4'},mark65='10bb965';"+from('function doorChannel65(','// null means not in a lobby')+'return [doorChannel65(),readDoor65(doorChannel65()),readDoor65]')
  const [channel,place,read]=door(['A','B','C'],10,9,false)
  assert.match(channel,/^[0-9a-f]{32}$/)
  assert.deepEqual(place,{count:3,mode:10,cat:9,code:'a1b2c3d4e5f60718293a4'})
  assert.equal(door(Array(8).fill('A'),1,0,true)[1].cat,255)
  assert.equal(read('f'.repeat(32)),null);assert.equal(read(undefined),null);assert.equal(read(channel+'0'),null)
})
