import type { GameDef } from '../types'
import Flechettes from './Flechettes'

export const DARTS_ROUNDS = 3
export const DARTS_PER_ROUND = 3
/** Seuil de réussite : d'après la simulation, il faut une main assez sûre (dispersion d'environ 2 cm). */
export const DARTS_WIN = 150

export const flechettes: GameDef = {
  id: 'flechettes',
  name: 'Fléchettes',
  tagline: '9 fléchettes pour faire le plus de points.',
  rules: `Glissez le doigt vers la cible pour lancer : la direction règle la visée, la longueur du geste règle la hauteur. ${DARTS_ROUNDS} volées de ${DARTS_PER_ROUND} fléchettes. Le triple compte trois fois, le double deux fois, le centre 25 ou 50.`,
  scoreLabel: 'Points',
  lowerIsBetter: false,
  requiresCharacter: false,
  winRule: `Marquer au moins ${DARTS_WIN} points`,
  formatScore: (v) => `${v} pts`,
  Component: Flechettes,
}
