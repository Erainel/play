import { supabase } from './supabase'
import { IS_LOCAL, SUPABASE_URL } from './config'
import { localAddScore, localMyScores, localScoresOfDay } from './local'
import { DEMO_CHARACTERS } from './demoCharacters'
import { fallbackGameFor, getGame } from '../games/registry'
import type { GameDef } from '../games/types'
import { seedFromKey, todayKey } from './dates'

export interface Character {
  id: number
  name: string
  photoUrl: string | null
  unlockAfterDays: number
}

export interface LeaderRow {
  rank: number
  userId: string
  pseudo: string
  value: number
}

export interface DailyGame {
  day: string
  seed: number
  game: GameDef
}

export async function fetchDailyGame(day: string): Promise<DailyGame> {
  const seed = seedFromKey(day)
  const fallback = fallbackGameFor(day)
  if (IS_LOCAL) return { day, seed, game: localPinnedGame(day, fallback) }
  // Le serveur fige le jeu d'un jour dès sa première demande : ajouter un jeu ne change plus un jour commencé.
  const { data, error } = await supabase.rpc('daily_game', { p_day: day, p_fallback: fallback.id })
  if (!error) return { day, seed, game: (typeof data === 'string' && getGame(data)) || fallback }
  const { data: row } = await supabase.from('daily_games').select('game_id').eq('day', day).maybeSingle()
  return { day, seed, game: (row && getGame(row.game_id)) || fallback }
}

/** Mode local : même règle que daily_game côté serveur, mémorisée sur l'appareil. */
function localPinnedGame(day: string, fallback: GameDef): GameDef {
  if (day > todayKey()) return fallback
  try {
    const pins = JSON.parse(localStorage.getItem('play-daily-games') || '{}') as Record<string, string>
    const pinned = pins[day] && getGame(pins[day])
    if (pinned) return pinned
    pins[day] = fallback.id
    localStorage.setItem('play-daily-games', JSON.stringify(pins))
  } catch { /* stockage indisponible */ }
  return fallback
}

/** Photo livrée avec l'app (« app:nom.webp », dossier public/characters) ou rangée dans le bucket « characters ». */
export function characterPhoto(path: string) {
  if (path.startsWith('app:')) return `${import.meta.env.BASE_URL}characters/${path.slice(4)}`
  return `${SUPABASE_URL}/storage/v1/object/public/characters/${path}`
}

export async function fetchCharacters(): Promise<Character[]> {
  if (IS_LOCAL) return DEMO_CHARACTERS
  const { data, error } = await supabase
    .from('characters')
    .select('id, name, photo_path, unlock_after_days, sort_order')
    .order('unlock_after_days')
    .order('sort_order')
  if (error || !data) return []
  return data.map((c) => ({
    id: c.id,
    name: c.name,
    photoUrl: c.photo_path ? characterPhoto(c.photo_path) : null,
    unlockAfterDays: c.unlock_after_days,
  }))
}

export async function fetchMyWonDays(): Promise<Set<string>> {
  if (IS_LOCAL) return new Set(localMyScores().filter((s) => s.won).map((s) => s.day))
  const { data, error } = await supabase.from('my_won_days').select('day')
  if (error || !data) return new Set()
  return new Set(data.map((d) => d.day as string))
}

/** Jours où le joueur a joué (gagné ou non). */
export async function fetchMyPlayedDays(): Promise<Set<string>> {
  if (IS_LOCAL) return new Set(localMyScores().map((s) => s.day))
  const { data, error } = await supabase.from('scores').select('day')
  if (error || !data) return new Set()
  return new Set(data.map((d) => d.day as string))
}

export async function saveScore(input: { day: string; gameId: string; value: number; won: boolean; characterId: number | null }) {
  if (IS_LOCAL) return localAddScore(input)
  const { error } = await supabase.from('scores').insert({
    day: input.day,
    game_id: input.gameId,
    value: input.value,
    won: input.won,
    character_id: input.characterId,
  })
  if (error) throw error
}

/** Top 10 d'un jour pour le jeu du jour : meilleure partie de chaque joueur. */
export async function fetchLeaderboard(day: string, gameId: string): Promise<LeaderRow[]> {
  if (IS_LOCAL) return localLeaderboard(day, gameId)
  const { data, error } = await supabase.rpc('leaderboard', { p_day: day, p_game_id: gameId, p_limit: 10 })
  if (error || !data) return []
  return (data as { rank: number; user_id: string; pseudo: string; value: number }[]).map((r) => ({
    rank: Number(r.rank),
    userId: r.user_id,
    pseudo: r.pseudo,
    value: Number(r.value),
  }))
}

export function unlockedCharacters(all: Character[], wonDays: number) {
  return all.filter((c) => c.unlockAfterDays <= wonDays)
}

export function nextUnlock(all: Character[], wonDays: number): Character | undefined {
  return all.find((c) => c.unlockAfterDays > wonDays)
}

/** Même règle que la fonction SQL leaderboard : meilleur score de chaque joueur, top 10. */
async function localLeaderboard(day: string, gameId: string): Promise<LeaderRow[]> {
  const scores = localScoresOfDay(day).filter((s) => s.gameId === gameId)
  if (!scores.length) return []
  const game = getGame(gameId)
  const lower = game?.lowerIsBetter ?? false
  const best = new Map<string, { pseudo: string; value: number; at: number }>()
  for (const s of scores) {
    const b = best.get(s.userId)
    const better = !b || (lower ? s.value < b.value : s.value > b.value) || (s.value === b.value && s.at < b.at)
    if (better) best.set(s.userId, { pseudo: s.pseudo, value: s.value, at: s.at })
  }
  return [...best.entries()]
    .sort(([, a], [, b]) => (lower ? a.value - b.value : b.value - a.value) || a.at - b.at)
    .slice(0, 10)
    .map(([userId, b], i) => ({ rank: i + 1, userId, pseudo: b.pseudo, value: b.value }))
}

/** Message personnel en attente pour le joueur connecté (affiché une seule fois), ou null. */
export async function fetchPendingMessage(): Promise<{ id: number; body: string } | null> {
  if (IS_LOCAL) return null
  const { data, error } = await supabase.rpc('pending_message')
  if (error || !Array.isArray(data) || !data.length) return null
  const row = data[0] as { id: number; body: string }
  return { id: row.id, body: row.body }
}

export async function markMessageSeen(id: number): Promise<void> {
  if (IS_LOCAL) return
  await supabase.rpc('mark_message_seen', { p_id: id })
}
