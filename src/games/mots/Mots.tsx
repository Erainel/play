import type React from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { GameProps } from '../types'
import { rng } from '../../lib/random'
import { makeRounds } from './bank'
import { MOTS_ROUNDS, MOTS_WIN } from './def'
import '../common.css'
import './mots.css'

/** Longueur du plus long morceau insécable, pour adapter la taille du texte à la place disponible. */
const fit = (w: string) => ({ '--len': Math.max(...w.split(/[ -]/).map((p, i, a) => p.length + (i < a.length - 1 ? 1 : 0))) }) as React.CSSProperties

export default function Mots({ onFinish }: GameProps) {
  // Nouvelles grilles à chaque partie : rejouer ne permet pas de retenir les réponses.
  const rounds = useMemo(() => makeRounds(rng(Math.floor(Math.random() * 2 ** 31))), [])
  const [started, setStarted] = useState(false)
  const [k, setK] = useState(0)
  const [found, setFound] = useState<Set<string>>(new Set())
  const [wrong, setWrong] = useState<string | null>(null)
  const [score, setScore] = useState(0)
  const [cleared, setCleared] = useState(false)
  const [over, setOver] = useState(false)
  const finishRef = useRef(onFinish)
  const timers = useRef<number[]>([])
  useEffect(() => { finishRef.current = onFinish }, [onFinish])
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])

  const round = rounds[k]
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const finish = (value: number) => {
    setOver(true)
    later(() => finishRef.current({ value, won: value >= MOTS_WIN }), 2200)
  }

  function tap(word: string) {
    if (over || cleared || found.has(word)) return
    if (!round.targets.has(word)) {
      setWrong(word)
      finish(score)
      return
    }
    const next = new Set(found).add(word)
    const nextScore = score + 1
    setFound(next)
    setScore(nextScore)
    if (next.size === round.targets.size) {
      setCleared(true)
      if (k + 1 >= rounds.length) return finish(nextScore)
      later(() => {
        setK(k + 1)
        setFound(new Set())
        setCleared(false)
      }, 900)
    }
  }

  if (!started) {
    return (
      <div className="game game__panel game__start">
        <p className="strong">Trouvez les tuiles liées à l'indice</p>
        <p className="muted" style={{ margin: 0 }}>3 ou 4 par manche · une erreur et c'est fini · objectif {MOTS_WIN} tuiles</p>
        <button className="btn btn--grad" onClick={() => setStarted(true)}>Commencer</button>
      </div>
    )
  }

  return (
    <div className="game mots">
      <div className="game__bar">
        <span className="game__chip">Manche {k + 1} / {MOTS_ROUNDS}</span>
        <span className="game__chip">{score} tuile{score > 1 ? 's' : ''}</span>
      </div>

      <div className={'mots__clue' + (cleared ? ' is-cleared' : '') + (wrong ? ' is-wrong' : '')}>
        <div className="mots__wordbox">
          <span className="mots__label">Indice</span>
          <span className="mots__word" style={fit(round.clue)}>{round.clue}</span>
        </div>
        <span className="mots__count" aria-label={`${found.size} trouvées sur ${round.targets.size}`}>
          {Array.from({ length: round.targets.size }, (_, i) => <i key={i} className={i < found.size ? 'is-on' : ''} />)}
        </span>
      </div>

      <div className={'mots__grid' + (wrong ? ' shake' : '')} key={k}>
        {round.board.map((w) => {
          const state = found.has(w) ? ' is-found' : w === wrong ? ' is-wrong' : over && round.targets.has(w) ? ' is-missed' : ''
          return (
            <button key={w} className={'mots__tile' + state} onClick={() => tap(w)} disabled={over}>
              <span style={fit(w)}>{w}</span>
            </button>
          )
        })}
      </div>

      <p className="mots__hint muted" aria-live="polite">
        {wrong ? `« ${wrong} » n'allait pas avec « ${round.clue} ».` : cleared ? (over ? 'Toutes les manches réussies !' : 'Bravo !') : `Encore ${round.targets.size - found.size} à trouver`}
      </p>
    </div>
  )
}
