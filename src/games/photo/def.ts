import type { GameDef } from '../types'
import Photo from './Photo'
import { PEOPLE, PHOTOS, PHOTO_TIME } from './logic'

/** Seuil de réussite : d'après la simulation, rarement atteint en appuyant au hasard, souvent en guettant le bon moment. */
export const PHOTO_WIN = 18

export const photo: GameDef = {
  id: 'photo',
  name: 'Photo de groupe',
  tagline: 'Tout le monde regarde l’objectif… ou presque.',
  rules: `${PEOPLE} personnages posent pour la photo de Noël, mais ils bougent sans arrêt : l'un se retourne, l'autre s'endort, éternue ou a le bonnet sur les yeux. Déclenchez quand le plus de monde regarde l'objectif. ${PHOTOS} photos, ${PHOTO_TIME} s chacune ; chaque visage réussi rapporte 1 point.`,
  scoreLabel: 'Visages',
  lowerIsBetter: false,
  requiresCharacter: false,
  winRule: `Réussir ${PHOTO_WIN} visages ou plus sur ${PEOPLE * PHOTOS}`,
  formatScore: (v) => `${v} / ${PEOPLE * PHOTOS}`,
  Component: Photo,
}
