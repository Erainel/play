// Vérifie la banque de « Trois indices » et génère src/games/indices/data.json.
// Usage : node scripts/indices.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const src = new URL('../src/games/indices/banque.txt', import.meta.url)
const out = new URL('../src/games/indices/data.json', import.meta.url)
export const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae')

const words = []
const errors = []
for (const [i, raw] of readFileSync(src, 'utf8').split('\n').entries()) {
  const line = raw.trim()
  if (!line || line.startsWith('#')) continue
  const m = line.match(/^(.+?) : (.+)$/)
  if (!m) { errors.push(`ligne ${i + 1} : format`); continue }
  const answers = m[1].split('/').map((s) => s.trim())
  const clues = m[2].split(',').map((s) => s.trim())
  if (clues.length !== 3 || clues.some((c) => !c)) errors.push(`ligne ${i + 1} : il faut 3 indices`)
  words.push({ w: answers, c: clues, line: i + 1 })
}
if (words.length !== 1000) errors.push(`${words.length} mots au lieu de 1000`)
const seen = new Map()
for (const { w, line } of words) for (const a of w) {
  const k = norm(a)
  if (seen.has(k)) errors.push(`« ${a} » en double (lignes ${seen.get(k)} et ${line})`)
  seen.set(k, line)
}
// Même famille : un mot de l'indice contient un mot de la réponse (ou l'inverse), ou ils partagent 5 lettres de début.
const tokens = (s) => norm(s).split(/[^a-z]+/).filter((t) => t.length >= 4)
const family = (a, b) => a.includes(b) || b.includes(a) || (a.length >= 5 && b.length >= 5 && a.slice(0, 5) === b.slice(0, 5))
for (const { w, c, line } of words) for (const clue of c) for (const a of w)
  for (const x of tokens(clue)) for (const y of tokens(a)) if (family(x, y)) errors.push(`ligne ${line} : « ${clue} » trop proche de « ${a} »`)

if (errors.length) { console.error(errors.join('\n')); process.exit(1) }
writeFileSync(out, JSON.stringify(words.map(({ w, c }) => ({ w, c }))) + '\n')
console.log(`${words.length} mots, ${words.length * 3} indices : data.json généré`)
