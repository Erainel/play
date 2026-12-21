import { useEffect, useState, type CSSProperties } from 'react'
import type { Character } from '../lib/data'
import { unlockedCharacters } from '../lib/data'
import { Avatar } from './Avatar'
import { IconLock } from './Icons'

// Personnages dont la cinématique a déjà été vue, par joueur et par appareil.
const keyFor = (userId: string) => `play-seen-characters:${userId}`
function readSeen(userId: string): number[] {
  try { return JSON.parse(localStorage.getItem(keyFor(userId)) || '[]') as number[] } catch { return [] }
}
function markSeen(userId: string, id: number) {
  try { localStorage.setItem(keyFor(userId), JSON.stringify([...new Set([...readSeen(userId), id])])) } catch { /* stockage indisponible */ }
}

/**
 * Cinématique « Nouveau personnage débloqué ! » : s'affiche pour chaque personnage débloqué
 * (hors personnages de départ) que le joueur n'a pas encore vu sur cet appareil.
 */
export function UnlockCinematic({ userId, characters, wonCount, ready }: { userId: string | undefined; characters: Character[]; wonCount: number; ready: boolean }) {
  const [queue, setQueue] = useState<Character[]>([])

  useEffect(() => {
    if (!ready || !userId) return
    const seen = new Set(readSeen(userId))
    const fresh = unlockedCharacters(characters, wonCount).filter((c) => c.unlockAfterDays > 0 && !seen.has(c.id))
    setQueue((q) => (q.length ? q : fresh))
  }, [ready, userId, characters, wonCount])

  const current = queue[0]
  if (!current || !userId) return null
  const next = () => { markSeen(userId, current.id); setQueue((q) => q.slice(1)) }

  return (
    <div className="unlock" role="dialog" aria-modal="true" aria-labelledby="unlock-title" key={current.id}>
      <div className="unlock__rays" aria-hidden="true" />
      <div className="unlock__stage">
        <div className="unlock__portrait">
          <span className="unlock__halo" aria-hidden="true" />
          <span className="unlock__avatar"><Avatar character={current} size={156} /></span>
          <span className="unlock__lock" aria-hidden="true"><IconLock size={34} /></span>
          <span className="unlock__flash" aria-hidden="true" />
          {Array.from({ length: 14 }, (_, i) => (
            <i key={i} className="unlock__spark" style={{ '--a': `${(i * 360) / 14}deg`, '--d': `${90 + (i % 3) * 28}px` } as CSSProperties} aria-hidden="true" />
          ))}
        </div>
        <p className="unlock__kicker">Nouveau personnage débloqué !</p>
        <h2 id="unlock-title" className="unlock__name">{current.name}</h2>
        <p className="unlock__sub">Débloqué grâce à vos {current.unlockAfterDays} jours réussis. Disponible dès maintenant dans les jeux avec personnage.</p>
        <button className="btn btn--grad unlock__btn" onClick={next} autoFocus>{queue.length > 1 ? 'Suivant' : 'Super !'}</button>
      </div>
    </div>
  )
}
