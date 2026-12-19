import { useCallback, useEffect, useMemo, useState } from 'react'
import type { GameProps } from '../types'
import { rng } from '../../lib/random'
import { formatSeconds } from '../format'
import { useStopwatch } from '../useStopwatch'
import { CALCUL_PENALTY_MS, CALCUL_QUESTIONS, CALCUL_WIN_MS } from './def'
import '../common.css'
import './calcul.css'

interface Question { text: string; answer: number }

/** Même série de calculs pour tout le monde ce jour-là, de plus en plus difficile. */
export function makeQuestions(seed: number): Question[] {
  const r = rng(seed)
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1))
  return Array.from({ length: CALCUL_QUESTIONS }, (_, i) => {
    if (i < 3) {
      const a = int(12, 59), b = int(11, 39)
      return r() < 0.5 ? { text: `${a} + ${b}`, answer: a + b } : { text: `${a + b} − ${b}`, answer: a }
    }
    if (i < 6) {
      const a = int(3, 9), b = int(4, 12)
      return { text: `${a} × ${b}`, answer: a * b }
    }
    if (i < 8) {
      const a = int(48, 160), b = int(27, 89)
      return r() < 0.5 ? { text: `${a} + ${b}`, answer: a + b } : { text: `${a} − ${b}`, answer: a - b }
    }
    const a = int(11, 19), b = int(3, 9)
    return r() < 0.5 ? { text: `${a} × ${b}`, answer: a * b } : { text: `${a * b} ÷ ${b}`, answer: a }
  })
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK']

export default function Calcul({ seed, onFinish }: GameProps) {
  const questions = useMemo(() => makeQuestions(seed), [seed])
  const [started, setStarted] = useState(false)
  const [i, setI] = useState(0)
  const [input, setInput] = useState('')
  const [errors, setErrors] = useState(0)
  const [flash, setFlash] = useState<{ id: number; ok: boolean; text: string } | null>(null)
  const done = i >= questions.length
  const { ms, read } = useStopwatch(started && !done)

  const submit = useCallback(() => {
    if (!input || done) return
    const ok = Number(input) === questions[i].answer
    const nextErrors = errors + (ok ? 0 : 1)
    setFlash({ id: Date.now(), ok, text: ok ? 'Juste' : `+${CALCUL_PENALTY_MS / 1000} s · ${questions[i].answer}` })
    setErrors(nextErrors)
    setInput('')
    if (i + 1 >= questions.length) {
      const total = Math.round(read()) + nextErrors * CALCUL_PENALTY_MS
      setI(i + 1)
      onFinish({ value: total, won: total <= CALCUL_WIN_MS })
    } else {
      setI(i + 1)
    }
  }, [input, done, questions, i, errors, read, onFinish])

  const press = useCallback((k: string) => {
    if (k === 'OK') return submit()
    if (k === '⌫') return setInput((v) => v.slice(0, -1))
    setInput((v) => (v.length < 4 ? v + k : v))
  }, [submit])

  useEffect(() => {
    if (!started || done) return
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') press('⌫')
      else if (e.key === 'Enter') press('OK')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [started, done, press])

  if (!started) {
    return (
      <div className="game game__panel game__start">
        <p className="strong">10 calculs · objectif {CALCUL_WIN_MS / 1000} s</p>
        <button className="btn btn--grad" onClick={() => setStarted(true)}>Commencer</button>
      </div>
    )
  }

  return (
    <div className="game calcul">
      <div className="game__bar">
        <span className="game__chip">{Math.min(i + 1, questions.length)} / {questions.length}</span>
        <span className="game__chip">{formatSeconds(ms)}</span>
        <span className="game__chip game__chip--pen" aria-label="Pénalités">+{(errors * CALCUL_PENALTY_MS) / 1000} s</span>
      </div>
      <div className="game__progress"><i style={{ width: `${(i / questions.length) * 100}%` }} /></div>
      <div className="game__panel calcul__screen">
        <p className="calcul__q">{done ? 'Terminé' : questions[i].text}</p>
        <p className="calcul__a" aria-live="polite">{input || ' '}</p>
      </div>
      <div className="calcul__pad">
        {KEYS.map((k) => (
          <button key={k} className={'calcul__key' + (k === 'OK' ? ' is-ok' : '')} onClick={() => press(k)} disabled={done} aria-label={k === '⌫' ? 'Effacer' : k}>
            {k}
          </button>
        ))}
      </div>
      {flash && <span key={flash.id} className={'game__flash' + (flash.ok ? ' is-ok' : '')}>{flash.text}</span>}
    </div>
  )
}
