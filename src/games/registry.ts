import type { GameDef } from './types'
import { reflexe } from './reflexe/def'

/** Tous les mini-jeux disponibles. Ajouter un jeu = l'ajouter ici (et dans la table games). */
export const GAMES: GameDef[] = [reflexe]

export function getGame(id: string): GameDef | undefined {
  return GAMES.find((g) => g.id === id)
}

/** Jeu par défaut d'un jour quand la base n'en fixe pas : rotation stable. */
export function fallbackGameFor(seed: number): GameDef {
  return GAMES[seed % GAMES.length]
}
