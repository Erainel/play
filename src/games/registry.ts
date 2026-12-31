import type { GameDef } from './types'
import { dayNumber } from '../lib/dates'
import { reflexe } from './reflexe/def'
import { calcul } from './calcul/def'
import { attrape } from './attrape/def'
import { penalty } from './penalty/def'
import { mots } from './mots/def'
import { boules } from './boules/def'
import { drive } from './drive/def'
import { toits } from './toits/def'
import { flechettes } from './flechettes/def'
import { indices } from './indices/def'
import { kart } from './kart/def'
import { memory } from './memory/def'
import { homerun } from './homerun/def'
import { empilage } from './empilage/def'
import { photo } from './photo/def'

/** Tous les mini-jeux disponibles. Ajouter un jeu = l'ajouter ici (et dans la table games). */
export const GAMES: GameDef[] = [reflexe, calcul, attrape, penalty, mots, boules, drive, toits, flechettes, indices, kart, memory, homerun, empilage, photo]

export function getGame(id: string): GameDef | undefined {
  return GAMES.find((g) => g.id === id)
}

/** Jeu par défaut d'un jour quand la base n'en fixe pas : chaque jeu revient tous les GAMES.length jours. */
export function fallbackGameFor(day: string): GameDef {
  return GAMES[dayNumber(day) % GAMES.length]
}
