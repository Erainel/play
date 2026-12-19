// Stockage local (localStorage) : remplace Supabase tant que la base n'est pas prête.
// Les comptes, la session et les scores ne quittent pas l'appareil.
import { LOCK_MINUTES, MAX_LOGIN_ATTEMPTS } from './config'

const KEY = 'play-local-v1'

interface LocalAccount { id: string; salt: string; pinHash: string; fails: number; lockedUntil: number | null }
export interface LocalScore { userId: string; pseudo: string; day: string; gameId: string; value: number; won: boolean; characterId: number | null; at: number }
interface LocalDb { accounts: Record<string, LocalAccount>; session: { userId: string; pseudo: string } | null; scores: LocalScore[] }

// Copie en mémoire : prend le relais si le navigateur refuse le stockage (cadre isolé, navigation privée).
let memory: LocalDb | null = null

function read(): LocalDb {
  try {
    const db = JSON.parse(localStorage.getItem(KEY) || 'null') as LocalDb | null
    if (db && db.accounts && Array.isArray(db.scores)) return db
  } catch { /* stockage illisible ou indisponible */ }
  return memory ? structuredClone(memory) : { accounts: {}, session: null, scores: [] }
}

function write(db: LocalDb) {
  memory = structuredClone(db)
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
  } catch { /* stockage indisponible : la copie en mémoire suffit pour la visite */ }
}

async function hashPin(salt: string, pin: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${pin}`))
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
}

function randomId() {
  return crypto.randomUUID()
}

export type LocalAuthResult = { ok: true } | { ok: false; message: string; lockedUntil?: number; remaining?: number }

export function localSession() {
  return read().session
}

export async function localSignUp(pseudo: string, pin: string): Promise<LocalAuthResult> {
  const db = read()
  if (db.accounts[pseudo]) return { ok: false, message: 'Ce pseudo est déjà pris sur cet appareil.' }
  const salt = randomId()
  const id = randomId()
  db.accounts[pseudo] = { id, salt, pinHash: await hashPin(salt, pin), fails: 0, lockedUntil: null }
  db.session = { userId: id, pseudo }
  write(db)
  return { ok: true }
}

export async function localSignIn(pseudo: string, pin: string): Promise<LocalAuthResult> {
  const db = read()
  const acc = db.accounts[pseudo]
  if (!acc) return { ok: false, message: 'Pseudo ou code incorrect.' }
  const now = Date.now()
  if (acc.lockedUntil && acc.lockedUntil > now) return { ok: false, message: '', lockedUntil: acc.lockedUntil }
  if ((await hashPin(acc.salt, pin)) !== acc.pinHash) {
    acc.fails = (acc.lockedUntil && acc.lockedUntil <= now ? 0 : acc.fails) + 1
    acc.lockedUntil = null
    if (acc.fails >= MAX_LOGIN_ATTEMPTS) {
      acc.lockedUntil = now + LOCK_MINUTES * 60_000
      acc.fails = 0
      write(db)
      return { ok: false, message: '', lockedUntil: acc.lockedUntil }
    }
    write(db)
    return { ok: false, message: '', remaining: MAX_LOGIN_ATTEMPTS - acc.fails }
  }
  acc.fails = 0
  acc.lockedUntil = null
  db.session = { userId: acc.id, pseudo }
  write(db)
  return { ok: true }
}

export function localSignOut() {
  const db = read()
  db.session = null
  write(db)
}

export function localAddScore(s: Omit<LocalScore, 'userId' | 'pseudo' | 'at'>) {
  const db = read()
  if (!db.session) throw new Error('Non connecté')
  db.scores.push({ ...s, userId: db.session.userId, pseudo: db.session.pseudo, at: Date.now() })
  write(db)
}

export function localMyScores(): LocalScore[] {
  const db = read()
  return db.session ? db.scores.filter((s) => s.userId === db.session!.userId) : []
}

export function localScoresOfDay(day: string): LocalScore[] {
  return read().scores.filter((s) => s.day === day)
}
