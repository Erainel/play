import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { PSEUDO_EMAIL_DOMAIN } from './config'

export const PSEUDO_RE = /^[a-z0-9_.-]{3,20}$/
export const PIN_RE = /^\d{6}$/

export function normalizePseudo(p: string) {
  return p.trim().toLowerCase()
}

function emailFor(pseudo: string) {
  return `${normalizePseudo(pseudo)}@${PSEUDO_EMAIL_DOMAIN}`
}

export type AuthResult = { ok: true } | { ok: false; message: string }

interface AuthCtx {
  session: Session | null
  pseudo: string | null
  loading: boolean
  signIn: (pseudo: string, pin: string) => Promise<AuthResult>
  signUp: (pseudo: string, pin: string) => Promise<AuthResult>
  signOut: () => Promise<void>
}

const Ctx = createContext<AuthCtx | null>(null)

function formatLock(until: string) {
  const t = new Date(until).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  return `Trop d'essais. Compte bloqué jusqu'à ${t}.`
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const pseudo = (session?.user.user_metadata?.pseudo as string | undefined) ?? null

  async function signIn(rawPseudo: string, pin: string): Promise<AuthResult> {
    const p = normalizePseudo(rawPseudo)
    if (!PSEUDO_RE.test(p) || !PIN_RE.test(pin)) return { ok: false, message: 'Pseudo ou code invalide.' }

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
    const { data, error } = await supabase.auth.signUp({ email: emailFor(p), password: pin, options: { data: { pseudo: p } } })
    if (error) {
      if (/registered|exists/i.test(error.message)) return { ok: false, message: 'Ce pseudo est déjà pris.' }
      return { ok: false, message: `Inscription impossible : ${error.message}` }
    }
    if (!data.session) return { ok: false, message: "Compte créé, mais la confirmation par e-mail est active côté Supabase : elle doit être désactivée." }
    return { ok: true }
  }

  async function signOut() {
    await supabase.auth.signOut()
  }

  return <Ctx.Provider value={{ session, pseudo, loading, signIn, signUp, signOut }}>{children}</Ctx.Provider>
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth hors AuthProvider')
  return c
}
