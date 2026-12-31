import { characterPhoto, type Character } from './data'

// Personnages du mode local, comme dans la table « characters » :
// photos dans public/characters.
export const DEMO_CHARACTERS: Character[] = [
  { id: 1, name: 'Pierrot', photoUrl: characterPhoto('app:pierrot.webp'), unlockAfterDays: 0 },
  { id: 2, name: 'Rosy', photoUrl: characterPhoto('app:rosy.webp'), unlockAfterDays: 0 },
  { id: 3, name: 'Isa', photoUrl: characterPhoto('app:isa.webp'), unlockAfterDays: 2 },
  { id: 4, name: 'Audrey', photoUrl: characterPhoto('app:audrey.webp'), unlockAfterDays: 3 },
  { id: 5, name: 'Rom', photoUrl: characterPhoto('app:rom.webp'), unlockAfterDays: 5 },
  { id: 6, name: 'Thérèse', photoUrl: characterPhoto('app:therese.webp'), unlockAfterDays: 7 },
  { id: 7, name: 'Fred', photoUrl: characterPhoto('app:fred.webp'), unlockAfterDays: 10 },
  { id: 8, name: 'Arlo', photoUrl: characterPhoto('app:arlo.webp'), unlockAfterDays: 13 },
  { id: 9, name: 'Cathy', photoUrl: characterPhoto('app:cathy.webp'), unlockAfterDays: 16 },
]
