// Vérifie la banque du jeu « Mots liés » et régénère data.json + docs/mots-lies.md.
// Usage : node scripts/mots.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const SRC = 'src/games/mots/banque.txt'
const split = (s) => s.split(',').map((w) => w.trim()).filter(Boolean)
const clues = []
for (const raw of readFileSync(SRC, 'utf8').split('\n')) {
  const line = raw.trim()
  if (!line || line.startsWith('#')) continue
  const m = line.match(/^(.+?)\s:\s(.+)$/)
  if (!m) throw new Error('Ligne illisible : ' + line)
  const [tilesPart, nearPart = ''] = m[2].split('|')
  clues.push({ clue: m[1].trim(), tiles: [...new Set(split(tilesPart))], near: [...new Set(split(nearPart))] })
}

const bank = [...new Set(clues.flatMap((c) => c.tiles))].sort((a, b) => a.localeCompare(b, 'fr'))
const inBank = new Set(bank)
const problems = []
const dup = clues.map((c) => c.clue).filter((c, i, a) => a.indexOf(c) !== i)
if (dup.length) problems.push('Indices en double : ' + dup.join(', '))
if (clues.length !== 100) problems.push(`${clues.length} indices (100 attendus)`)
if (bank.length !== 400) problems.push(`${bank.length} tuiles (400 attendues)`)
for (const c of clues) {
  if (c.tiles.length < 4) problems.push(`« ${c.clue} » n'a que ${c.tiles.length} tuiles liées`)
  const both = c.tiles.filter((t) => c.near.includes(t))
  if (both.length) problems.push(`« ${c.clue} » : ${both.join(', ')} à la fois liée(s) et proche(s)`)
  c.near = c.near.filter((t) => inBank.has(t) && !c.tiles.includes(t) && t !== c.clue)
}
// Pièges possibles : ni liés, ni proches, ni l'indice lui-même, ni liés à un indice voisin
// (un indice qui partage au moins 2 tuiles avec celui-ci).
for (const c of clues) {
  const banned = new Set([...c.tiles, ...c.near, c.clue])
  for (const o of clues) {
    if (o === c) continue
    if (o.tiles.filter((t) => c.tiles.includes(t)).length >= 2) o.tiles.forEach((t) => banned.add(t))
  }
  c.pool = bank.filter((t) => !banned.has(t)).length
  if (c.pool < 40) problems.push(`« ${c.clue} » : seulement ${c.pool} pièges possibles`)
}
const usage = Object.fromEntries(bank.map((t) => [t, clues.filter((c) => c.tiles.includes(t)).map((c) => c.clue)]))

console.log(`${clues.length} indices · ${bank.length} tuiles · ${clues.reduce((n, c) => n + c.tiles.length, 0)} associations`)
console.log('Pièges possibles par indice : min', Math.min(...clues.map((c) => c.pool)), '· max', Math.max(...clues.map((c) => c.pool)))
if (problems.length) { console.log('\nÀ corriger :\n- ' + problems.join('\n- ')); process.exitCode = 1 }

const data = { tiles: bank, clues: clues.map((c) => ({ clue: c.clue, tiles: c.tiles.map((t) => bank.indexOf(t)), near: c.near.map((t) => bank.indexOf(t)) })) }
writeFileSync('src/games/mots/data.json', JSON.stringify(data) + '\n')

let md = `# Mots liés : banque de mots\n\nFichier généré par \`node scripts/mots.mjs\` à partir de \`src/games/mots/banque.txt\` : ne pas modifier à la main.\n\n`
md += `- ${clues.length} indices, ${bank.length} tuiles, ${clues.reduce((n, c) => n + c.tiles.length, 0)} associations.\n`
md += `- **Tuiles liées** : bonnes réponses possibles (3 ou 4 sont tirées à chaque manche).\n`
md += `- **Proches** : tuiles jamais posées sur le plateau avec cet indice, car trop voisines pour servir de piège.\n`
md += `- En plus, une tuile liée à un indice voisin (qui partage au moins 2 tuiles avec l'indice joué) n'est jamais un piège.\n\n`
md += `## Associations\n\n| Indice | Tuiles liées | Proches (dans la banque) |\n|---|---|---|\n`
for (const c of clues) md += `| **${c.clue}** | ${c.tiles.join(', ')} | ${c.near.join(', ') || '—'} |\n`
md += `\n## Les ${bank.length} tuiles\n\n| Tuile | Indices liés |\n|---|---|\n`
for (const t of bank) md += `| ${t} | ${usage[t].join(', ')} |\n`
writeFileSync('docs/mots-lies.md', md)
