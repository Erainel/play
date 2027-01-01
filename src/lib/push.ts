import { useCallback, useEffect, useState } from 'react'
import { IS_LOCAL } from './config'
import { supabase } from './supabase'

/** Clé publique d'envoi (VAPID). La clé privée correspondante est uniquement dans les secrets Supabase. */
const VAPID_PUBLIC_KEY = 'BIsDUE5tQhUheQYvi9fR8RzU6aC_P7xczrZr32XX2L8ZwuSi4-wIiKbFUVDcCYAm5o_98TBY5JCBn5OZEIwwWkw'

/**
 * unsupported : navigateur sans notifications ; ios-install : iPhone/iPad, il faut d'abord installer l'app ;
 * denied : refusées dans les réglages du téléphone ; off / on : état de cet appareil.
 */
export type PushState = 'loading' | 'unsupported' | 'ios-install' | 'denied' | 'off' | 'on'

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

function keyBytes(base64url: string) {
  const b64 = (base64url + '='.repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
}

export function usePush() {
  const [state, setState] = useState<PushState>('loading')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
    if (IS_LOCAL || !supported) { setState(isIOS() && !isStandalone() ? 'ios-install' : 'unsupported'); return }
    if (Notification.permission === 'denied') { setState('denied'); return }
    const reg = await navigator.serviceWorker.ready
    const sub = await reg.pushManager.getSubscription()
    setState(sub && Notification.permission === 'granted' ? 'on' : 'off')
  }, [])

  useEffect(() => { refresh().catch(() => setState('unsupported')) }, [refresh])

  const enable = useCallback(async () => {
    setBusy(true); setError(null)
    try {
      // Demandé directement au toucher du bouton (obligatoire sur iPhone).
      const perm = await Notification.requestPermission()
      if (perm !== 'granted') { setState(perm === 'denied' ? 'denied' : 'off'); return }
      const reg = await navigator.serviceWorker.ready
      const sub = (await reg.pushManager.getSubscription())
        ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC_KEY) }))
      const j = sub.toJSON()
      const { error: e } = await supabase.rpc('save_push_subscription', { p_endpoint: sub.endpoint, p_p256dh: j.keys?.p256dh, p_auth: j.keys?.auth })
      if (e) { await sub.unsubscribe().catch(() => {}); throw e }
      setState('on')
    } catch {
      setError("Impossible d'activer les notifications. Réessayez.")
    } finally { setBusy(false) }
  }, [])

  const disable = useCallback(async () => {
    setBusy(true); setError(null)
    try {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()
      if (sub) {
        await supabase.rpc('delete_push_subscription', { p_endpoint: sub.endpoint })
        await sub.unsubscribe()
      }
      setState('off')
    } catch {
      setError('Impossible de désactiver les notifications. Réessayez.')
    } finally { setBusy(false) }
  }, [])

  return { state, busy, error, enable, disable }
}
