import { readFileSync, mkdirSync, copyFileSync } from 'node:fs'
import { Script } from 'node:vm'
const html = readFileSync('site/index.html', 'utf8')
if (/https?:\/\/(?:localhost|127\.0\.0\.1)|personal-imdb|lastLetterIMDb|file:\/\/\/|github_pat_|-----BEGIN [A-Z ]*PRIVATE KEY/.test(html)) throw Error('Local or sensitive reference in the site')
for (const [, attrs, source] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
  if (attrs.includes('application/json')) JSON.parse(source)
  else new Script(source)
}
mkdirSync('dist/api', {recursive:true})
for (const file of ['index.html','api/health']) copyFileSync('site/'+file, 'dist/'+file)
console.log('Static site built in dist')
