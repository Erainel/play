import { useEffect, useRef, useState } from 'react'
import type { GameProps } from '../types'
import type { Character } from '../../lib/data'
import { Avatar } from '../../components/Avatar'
import { MEMORY_PAIRS, MEMORY_WIN } from './def'
import '../common.css'
import './memory.css'

// Si moins de 10 personnages sont débloqués, on complète avec des figures de Noël.
const FILLERS = ['🎅', '⛄', '🦌', '🧝', '🎄', '🎁', '🔔', '⭐', '🍪', '🕯️']

type Face = { key: string; character: Character | null; emoji: string }
interface Card { id: number; face: Face }

// Le jeu est mélangé à chaque partie (et non selon le jour) : rejouer ne permet pas d'apprendre les positions.
function deal(characters: Character[]): Card[] {
  const faces: Face[] = characters.slice(0, MEMORY_PAIRS).map((c) => ({ key: 'c' + c.id, character: c, emoji: '' }))
  for (let i = 0; faces.length < MEMORY_PAIRS; i++) faces.push({ key: 'e' + i, character: null, emoji: FILLERS[i] })
  const cards = [...faces, ...faces].map((face, id) => ({ id, face }))
  for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]] }
  return cards
}

export default function Memory({ characters, onFinish }: GameProps) {
  const [cards] = useState(() => deal(characters))
  const [open, setOpen] = useState<number[]>([])
  const [matched, setMatched] = useState<Set<string>>(new Set())
  const [flips, setFlips] = useState(0)
  const [done, setDone] = useState(false)
  const finishRef = useRef(onFinish)
  const timer = useRef(0)
  useEffect(() => { finishRef.current = onFinish }, [onFinish])
  useEffect(() => () => window.clearTimeout(timer.current), [])

  function tap(i: number) {
    const card = cards[i]
    if (done || matched.has(card.face.key) || open.includes(i)) return
    // Deux cartes différentes encore visibles : on les recache tout de suite et on continue.
    const current = open.length >= 2 ? [] : open
    window.clearTimeout(timer.current)
    const next = [...current, i]
    const n = flips + 1
    setFlips(n)
    setOpen(next)
    if (next.length < 2) return
    const [a, b] = next
    if (cards[a].face.key === cards[b].face.key) {
      const m = new Set(matched).add(card.face.key)
      setMatched(m)
      setOpen([])
      if (m.size === MEMORY_PAIRS) {
        setDone(true)
        timer.current = window.setTimeout(() => finishRef.current({ value: n, won: n <= MEMORY_WIN }), 1400)
      }
    } else {
      timer.current = window.setTimeout(() => setOpen([]), 900)
    }
  }

  return (
    <div className="game">
      <div className="memory__bar">
        <span className="game__chip">{flips} retournement{flips > 1 ? 's' : ''}</span>
        <span className="game__chip">{matched.size} / {MEMORY_PAIRS} paires</span>
      </div>
      <div className={'memory__grid' + (done ? ' is-done' : '')}>
        {cards.map((c, i) => {
          const up = open.includes(i) || matched.has(c.face.key)
          return (
            <button key={c.id} className={'memory__card' + (up ? ' is-up' : '') + (matched.has(c.face.key) ? ' is-found' : '')}
              onClick={() => tap(i)} aria-label={up ? (c.face.character?.name ?? c.face.emoji) : 'Carte cachée'}>
              <span className="memory__inner">
                <span className="memory__back" />
                <span className="memory__front">
                  {c.face.character ? <Avatar character={c.face.character} size={56} /> : <span className="memory__emoji">{c.face.emoji}</span>}
                  {c.face.character && <small>{c.face.character.name}</small>}
                </span>
              </span>
            </button>
          )
        })}
      </div>
      <p className="muted memory__hint">{done ? `Bravo ! Toutes les paires en ${flips} retournements.` : `Objectif : ${MEMORY_WIN} retournements au plus (minimum possible : ${MEMORY_PAIRS * 2}).`}</p>
    </div>
  )
}
