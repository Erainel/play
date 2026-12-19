import data from './data.json'
import { MOTS_ROUNDS, MOTS_TILES } from './def'

export interface Round { clue: string; board: string[]; targets: Set<string> }

const { tiles, clues } = data as { tiles: string[]; clues: { clue: string; tiles: number[]; near: number[] }[] }

/**
 * Pièges possibles pour un indice : toutes les tuiles sauf ses tuiles liées, ses tuiles proches,
 * l'indice lui-même et les tuiles d'un indice voisin (qui partage au moins 2 tuiles avec lui).
 */
const decoyPools = clues.map((c) => {
  const own = new Set(c.tiles)
  const banned = new Set([...c.tiles, ...c.near])
  for (const o of clues) {
    if (o !== c && o.tiles.filter((t) => own.has(t)).length >= 2) o.tiles.forEach((t) => banned.add(t))
  }
  return tiles.map((_, i) => i).filter((i) => !banned.has(i) && tiles[i] !== c.clue)
})

function pick<T>(list: T[], n: number, r: () => number): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a.slice(0, n)
}

/** Même suite de manches pour tout le monde ce jour-là. */
export function makeRounds(r: () => number): Round[] {
  return pick(clues.map((_, i) => i), MOTS_ROUNDS, r).map((ci) => {
    const c = clues[ci]
    const n = r() < 0.5 ? 3 : 4
    const targets = pick(c.tiles, n, r)
    const decoys = pick(decoyPools[ci], MOTS_TILES - n, r)
    return {
      clue: c.clue,
      board: pick([...targets, ...decoys], MOTS_TILES, r).map((i) => tiles[i]),
      targets: new Set(targets.map((i) => tiles[i])),
    }
  })
}
