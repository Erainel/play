// Valeurs publiques : la clé « publishable » de Supabase est faite pour le code client.
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? 'https://inzyxcinrmxztmwhovgv.supabase.co'
export const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_7KoTfvCcJfXd5djNEZCavQ_mFPnpEgB'

// Les comptes se créent avec un pseudo et un code à 6 chiffres.
// Supabase Auth exige un e-mail : on dérive une adresse interne (jamais utilisée pour écrire).
export const PSEUDO_EMAIL_DOMAIN = 'joueurs.play-erainel.app'

// Fuseau de référence pour « le jeu du jour ».
export const GAME_TIMEZONE = 'Europe/Paris'

// Verrouillage : nombre d'essais de code erronés avant blocage temporaire.
export const MAX_LOGIN_ATTEMPTS = 3

// Où sont stockés comptes et scores.
// 'supabase' (défaut) : comptes, scores et classements partagés via Supabase.
// 'local'             : tout dans le navigateur (localStorage), pratique pour développer hors ligne.
export const DATA_MODE: 'local' | 'supabase' = import.meta.env.VITE_DATA_MODE === 'local' ? 'local' : 'supabase'
export const IS_LOCAL = DATA_MODE === 'local'

// Durée du blocage après trop d'essais (aligné sur la migration SQL).
export const LOCK_MINUTES = 15
