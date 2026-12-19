// Installation de l'app sur l'écran d'accueil (PWA).
// Android / Chrome : le navigateur envoie « beforeinstallprompt », qu'on garde pour ouvrir sa boîte d'installation.
// iPhone / iPad : aucune API, on explique le geste (Partager → Sur l'écran d'accueil).
import { useSyncExternalStore } from 'react'

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export type Platform =
  | 'installed' // ouverte depuis l'icône
  | 'ios' // Safari, Chrome ou Edge sur iPhone / iPad
  | 'android' // navigateur Android
  | 'inapp' // navigateur intégré à une autre app (WhatsApp, Messenger, Instagram…)
  | 'desktop'

let deferred: InstallPromptEvent | null = null
let installedNow = false
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as InstallPromptEvent; notify() })
  window.addEventListener('appinstalled', () => { deferred = null; installedNow = true; notify() })
}

const ua = () => navigator.userAgent
export const isIOS = () => /iPhone|iPad|iPod/.test(ua()) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const isAndroid = () => /Android/.test(ua())
const isInApp = () => /FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Messenger|Snapchat|LinkedInApp|Line\/|MicroMessenger|; wv\)/.test(ua())

export function isStandalone() {
  return installedNow || window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
}

export function platform(): Platform {
  if (isStandalone()) return 'installed'
  if (isInApp()) return 'inapp'
  if (isIOS()) return 'ios'
  if (isAndroid()) return 'android'
  return 'desktop'
}

/** Ouvre la boîte d'installation du navigateur (Android, Chrome ordinateur). */
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false
  const e = deferred
  deferred = null
  notify()
  await e.prompt()
  const { outcome } = await e.userChoice
  return outcome === 'accepted'
}

let snap = { canPrompt: false, platform: 'desktop' as Platform }
function getSnapshot() {
  const next = { canPrompt: !!deferred, platform: platform() }
  if (next.canPrompt !== snap.canPrompt || next.platform !== snap.platform) snap = next
  return snap
}
function subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l) }

export function useInstall() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

// Bandeau : « Plus tard » le cache 7 jours, « Ne plus afficher » pour de bon.
const KEY = 'play-install-banner'
export function bannerHidden() {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'never' || (v !== null && Date.now() < Number(v))
  } catch { return false }
}
export function hideBanner(forever: boolean) {
  try { localStorage.setItem(KEY, forever ? 'never' : String(Date.now() + 7 * 86_400_000)) } catch { /* stockage indisponible */ }
}
