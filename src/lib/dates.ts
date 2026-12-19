import { GAME_TIMEZONE } from './config'

/** Date du jour au format AAAA-MM-JJ dans le fuseau du jeu. */
export function todayKey(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: GAME_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

export function parseKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d, 12))
}

export function addDays(key: string, delta: number): string {
  const d = parseKey(key)
  d.setUTCDate(d.getUTCDate() + delta)
  return d.toISOString().slice(0, 10)
}

export function formatLong(key: string): string {
  const s = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(parseKey(key))
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function formatShort(key: string): string {
  return new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(parseKey(key))
}

export function monthLabel(year: number, month: number): string {
  const s = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month, 1, 12)))
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** Cases d'un mois, semaines commençant le lundi. null = case vide. */
export function monthGrid(year: number, month: number): (string | null)[] {
  const first = new Date(Date.UTC(year, month, 1, 12))
  const offset = (first.getUTCDay() + 6) % 7
  const days = new Date(Date.UTC(year, month + 1, 0, 12)).getUTCDate()
  const cells: (string | null)[] = Array(offset).fill(null)
  for (let d = 1; d <= days; d++) {
    cells.push(`${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`)
  }
  return cells
}

/** Petit hachage stable pour dériver une graine à partir d'une date. */
export function seedFromKey(key: string): number {
  let h = 2166136261
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** Numéro du jour (jours écoulés depuis le 1er janvier 1970). */
export function dayNumber(key: string): number {
  return Math.round(parseKey(key).getTime() / 86_400_000)
}
