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
