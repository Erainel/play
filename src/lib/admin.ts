import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { IS_LOCAL } from './config'
import { useAuth } from './auth'

/** Le joueur connecté est-il administrateur ? (null tant que la réponse n'est pas connue) */
export function useIsAdmin(): boolean | null {
  const { user } = useAuth()
  const [admin, setAdmin] = useState<{ id: string; value: boolean } | null>(null)
  useEffect(() => {
    if (!user) return
    let alive = true
    if (IS_LOCAL) { setAdmin({ id: user.id, value: user.pseudo === 'romain' }); return }
    supabase.from('profiles').select('is_admin').eq('id', user.id).maybeSingle()
      .then(({ data }) => { if (alive) setAdmin({ id: user.id, value: !!(data as { is_admin?: boolean } | null)?.is_admin }) })
    return () => { alive = false }
  }, [user])
  if (!user) return false
  return admin && admin.id === user.id ? admin.value : null
}
