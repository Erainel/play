import type { GameDef } from '../types'
import Homerun from './Homerun'

export const HOMERUN_SHOTS = 3
/** Seuil de réussite : d'après la simulation, atteint une fois sur deux avec une frappe à ±55 ms près. */
export const HOMERUN_WIN = 1000

export const homerun: GameDef = {
  id: 'homerun',
  name: 'Home run de Noël',
  tagline: 'Frappez la balle le plus loin possible.',
  rules: `La balle, avec la tête d'un personnage, tombe devant votre batteur : touchez l'écran quand elle passe dans la zone verte. Trop tôt, elle monte en chandelle ; trop tard, elle part au ras du sol. En vol, cadeaux et étoiles filantes la relancent, les nuages la freinent ; au sol, les bonshommes de neige la font rebondir, le verglas la fait glisser et les congères l'arrêtent. ${HOMERUN_SHOTS} coups, les distances s'additionnent.`,
  scoreLabel: 'Distance',
  lowerIsBetter: false,
  requiresCharacter: true,
  winRule: `Cumuler ${HOMERUN_WIN} m ou plus sur les ${HOMERUN_SHOTS} coups`,
  formatScore: (v) => `${v.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} m`,
  Component: Homerun,
}
