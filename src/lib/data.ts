import { supabase } from './supabase'
import { IS_LOCAL, SUPABASE_URL } from './config'
import { localAddScore, localMyScores, localScoresOfDay } from './local'
import { DEMO_CHARACTERS } from './demoCharacters'
import { fallbackGameFor, getGame } from '../games/registry'
import type { GameDef } from '../games/types'
import { seedFromKey } from './dates'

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
  if (IS_LOCAL) return { day, seed, game: fallbackGameFor(day) }
  const { data } = await supabase.from('daily_games').select('game_id').eq('day', day).maybeSingle()
  const game = (data && getGame(data.game_id)) || fallbackGameFor(day)
  return { day, seed, game }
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

export async function fetchLeaderboard(day: string): Promise<LeaderRow[]> {
  if (IS_LOCAL) return localLeaderboard(day)
  const { data, error } = await supabase.rpc('leaderboard', { p_day: day, p_limit: 10 })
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
async function localLeaderboard(day: string): Promise<LeaderRow[]> {
  const scores = localScoresOfDay(day)
  if (!scores.length) return []
  const game = getGame(scores[0].gameId)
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
