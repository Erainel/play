// Mot de passe : un partenaire fait deviner un mot avec jusqu'à trois mots-indices.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { GameProps } from '../types'
import type { Character } from '../../lib/data'
import { rng } from '../../lib/random'
import { Avatar } from '../../components/Avatar'
import { isRight } from './match'
import { INDICES_WIN, INDICES_WORDS } from './def'
import bank from './data.json'
import '../common.css'
import './indices.css'

interface Entry { w: string[]; c: string[] }
type Turn = { guess: string; ok: boolean }

function Face({ character, label, size }: { character: Character | null; label: string; size: number }) {
  if (character) return <Avatar character={character} size={size} />
  return <span className="avatar indices__anon" style={{ width: size, height: size, fontSize: size * 0.3 }}>{label}</span>
}

export default function Indices({ character, characters, onFinish }: GameProps) {
  // Nouveaux mots à chaque partie : rejouer ne permet pas de retenir les réponses.
  const words = useMemo(() => {
    const r = rng(Math.floor(Math.random() * 2 ** 31)), list = bank as Entry[], picked = new Set<number>()
    while (picked.size < INDICES_WORDS) picked.add(Math.floor(r() * list.length))
    return [...picked].map((i) => list[i])
  }, [])
  const others = useMemo(() => characters.filter((c) => c.id !== character?.id), [characters, character])

  const [partner, setPartner] = useState<Character | null>(others[0] ?? null)
  const [started, setStarted] = useState(false)
  const [k, setK] = useState(0)
  const [turns, setTurns] = useState<Turn[]>([])
  const [clues, setClues] = useState(1)
  const [guess, setGuess] = useState('')
  const [score, setScore] = useState(0)
  const [found, setFound] = useState(0)
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const finishRef = useRef(onFinish)
  const timers = useRef<number[]>([])
  useEffect(() => { finishRef.current = onFinish }, [onFinish])
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))

  const word = words[k]
  const solved = turns.some((t) => t.ok)
  const failed = !solved && turns.length >= 3
  const done = solved || failed
  useEffect(() => { if (started && !done) input.current?.focus() }, [started, done, clues, k])

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const g = guess.trim()
    if (!g || done || turns.length >= clues) return
    const ok = isRight(g, word.w)
    setTurns((t) => [...t, { guess: g, ok }])
    setGuess('')
    if (ok) {
      setScore((s) => s + 4 - clues)
      setFound((f) => f + 1)
    } else if (clues < 3) later(() => setClues((c) => c + 1), 700)
  }

  function next() {
    if (k + 1 >= INDICES_WORDS) {
      setOver(true)
      later(() => finishRef.current({ value: score, won: found >= INDICES_WIN }), 1800)
      return
    }
    setK(k + 1)
    setTurns([])
    setClues(1)
  }

  if (!started) {
    return (
      <div className="game">
        <div className="game__panel indices__intro">
          <p className="strong">Qui vous fait deviner ?</p>
          {others.length > 0 ? (
            <div className="indices__partners">
              {others.map((c) => (
                <button key={c.id} className={'chars__item chars__pick' + (partner?.id === c.id ? ' is-on' : '')} onClick={() => setPartner(c)} aria-pressed={partner?.id === c.id}>
                  <Avatar character={c} size={56} />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="muted">Débloquez d'autres personnages pour choisir votre partenaire.</p>
          )}
          <p className="muted">{INDICES_WORDS} mots à trouver, jusqu'à 3 indices par mot. Objectif : {INDICES_WIN} mots.</p>
          <button className="btn btn--grad" onClick={() => setStarted(true)}>Commencer</button>
        </div>
      </div>
    )
  }

  return (
    <div className="game indices">
      <div className="game__bar">
        <span className="game__chip">Mot {k + 1}/{INDICES_WORDS}</span>
        <span className="game__chip">{score} pt{score > 1 ? 's' : ''} · {found} trouvé{found > 1 ? 's' : ''}</span>
      </div>
      <div className="game__progress"><i style={{ width: `${((k + (done ? 1 : 0)) / INDICES_WORDS) * 100}%` }} /></div>

      <div className="game__panel indices__stage">
        <div className="indices__row">
          <Face character={partner} label="?" size={58} />
          <div className="indices__bubbles">
            <span className="indices__who">{partner ? partner.name : 'Votre partenaire'}</span>
            {word.c.slice(0, clues).map((c, i) => (
              <span key={i} className={'indices__clue' + (i === clues - 1 && !done ? ' is-new' : '')}>{c}</span>
            ))}
          </div>
        </div>
        <div className="indices__row is-me">
          <div className="indices__bubbles">
            <span className="indices__who">{character ? character.name : 'Vous'}</span>
            {turns.map((t, i) => (
              <span key={i} className={'indices__guess' + (t.ok ? ' is-ok' : ' is-ko')}>{t.ok ? '✓' : '✗'} {t.guess}</span>
            ))}
          </div>
          <Face character={character} label="Vous" size={58} />
        </div>
      </div>

      {done ? (
        <div className="game__panel indices__result">
          <p className={solved ? 'indices__verdict is-ok' : 'indices__verdict'}>
            {solved ? `Trouvé ! +${4 - clues} point${4 - clues > 1 ? 's' : ''}` : 'Pas trouvé…'}
          </p>
          <p>Le mot était <strong>{word.w[0]}</strong></p>
          {!over && <button className="btn btn--grad" onClick={next}>{k + 1 >= INDICES_WORDS ? 'Voir le score' : 'Mot suivant'}</button>}
        </div>
      ) : (
        <form className="indices__form" onSubmit={submit}>
          <input
            ref={input}
            className="indices__input"
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            placeholder="Votre réponse"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            maxLength={40}
            disabled={turns.length >= clues}
            aria-label="Votre réponse"
          />
          <button className="btn btn--grad" type="submit" disabled={!guess.trim() || turns.length >= clues}>Proposer</button>
        </form>
      )}
    </div>
  )
}
