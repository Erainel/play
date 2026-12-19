import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { IS_LOCAL, PSEUDO_EMAIL_DOMAIN } from './config'
import { localSession, localSignIn, localSignOut, localSignUp } from './local'

export const PSEUDO_RE = /^[a-z0-9_.-]{3,20}$/
export const PIN_RE = /^\d{6}$/

export function normalizePseudo(p: string) {
  return p.trim().toLowerCase()
}

function emailFor(pseudo: string) {
  return `${normalizePseudo(pseudo)}@${PSEUDO_EMAIL_DOMAIN}`
}

export type AuthResult = { ok: true } | { ok: false; message: string }

export interface AppUser { id: string; pseudo: string }

interface AuthCtx {
  user: AppUser | null
  pseudo: string | null
  loading: boolean
  signIn: (pseudo: string, pin: string) => Promise<AuthResult>
  signUp: (pseudo: string, pin: string) => Promise<AuthResult>
  signOut: () => Promise<void>
}

const Ctx = createContext<AuthCtx | null>(null)

function formatLock(until: string | number) {
  const t = new Date(until).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  return `Trop d'essais. Compte bloqué jusqu'à ${t}.`
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [localUser, setLocalUser] = useState<AppUser | null>(() => {
    const s = IS_LOCAL ? localSession() : null
    return s ? { id: s.userId, pseudo: s.pseudo } : null
  })
  const [loading, setLoading] = useState(!IS_LOCAL)

  useEffect(() => {
    if (IS_LOCAL) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const user: AppUser | null = IS_LOCAL
    ? localUser
    : session ? { id: session.user.id, pseudo: (session.user.user_metadata?.pseudo as string | undefined) ?? '' } : null
  const pseudo = user?.pseudo || null

  function syncLocal() {
    const s = localSession()
    setLocalUser(s ? { id: s.userId, pseudo: s.pseudo } : null)
  }

  async function signIn(rawPseudo: string, pin: string): Promise<AuthResult> {
    const p = normalizePseudo(rawPseudo)
    if (!PSEUDO_RE.test(p) || !PIN_RE.test(pin)) return { ok: false, message: 'Pseudo ou code invalide.' }

    if (IS_LOCAL) {
      const r = await localSignIn(p, pin)
      if (r.ok) { syncLocal(); return r }
      if (r.lockedUntil) return { ok: false, message: formatLock(r.lockedUntil) }
      if (r.remaining != null) return { ok: false, message: `Pseudo ou code incorrect. Encore ${r.remaining} essai${r.remaining > 1 ? 's' : ''}.` }
      return { ok: false, message: r.message }
    }

    const { data: status } = await supabase.rpc('login_status', { p_pseudo: p })
    const st = Array.isArray(status) ? status[0] : status
    if (st?.locked_until) return { ok: false, message: formatLock(st.locked_until) }

    const { error } = await supabase.auth.signInWithPassword({ email: emailFor(p), password: pin })
    if (error) {
      const { data: after } = await supabase.rpc('report_login_failure', { p_pseudo: p })
      const a = Array.isArray(after) ? after[0] : after
      if (a?.locked_until) return { ok: false, message: formatLock(a.locked_until) }
      const left = a?.remaining
      return { ok: false, message: left != null ? `Pseudo ou code incorrect. Encore ${left} essai${left > 1 ? 's' : ''}.` : 'Pseudo ou code incorrect.' }
    }
    await supabase.rpc('report_login_success')
    return { ok: true }
  }

  async function signUp(rawPseudo: string, pin: string): Promise<AuthResult> {
    const p = normalizePseudo(rawPseudo)
    if (!PSEUDO_RE.test(p)) return { ok: false, message: 'Pseudo : 3 à 20 caractères (lettres, chiffres, . _ -).' }
    if (!PIN_RE.test(pin)) return { ok: false, message: 'Le code doit contenir exactement 6 chiffres.' }
    if (IS_LOCAL) {
      const r = await localSignUp(p, pin)
      if (r.ok) syncLocal()
      return r.ok ? r : { ok: false, message: r.message }
    }
    const { data, error } = await supabase.auth.signUp({ email: emailFor(p), password: pin, options: { data: { pseudo: p } } })
    if (error) {
      if (/registered|exists/i.test(error.message)) return { ok: false, message: 'Ce pseudo est déjà pris.' }
      return { ok: false, message: `Inscription impossible : ${error.message}` }
    }
    if (!data.session) return { ok: false, message: "Compte créé, mais la confirmation par e-mail est active côté Supabase : elle doit être désactivée." }
    return { ok: true }
  }

  async function signOut() {
    if (IS_LOCAL) { localSignOut(); syncLocal(); return }
    await supabase.auth.signOut()
  }

  return <Ctx.Provider value={{ user, pseudo, loading, signIn, signUp, signOut }}>{children}</Ctx.Provider>
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth hors AuthProvider')
  return c
}
