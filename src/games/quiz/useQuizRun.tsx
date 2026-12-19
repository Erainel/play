import { useRef, useState } from 'react'
import { formatSeconds } from '../format'
import { useStopwatch } from '../useStopwatch'
import type { GameResult } from '../types'

export const QUIZ_PENALTY_MS = 5000
export const QUIZ_MAX_ERRORS = 1

/** Chrono + pénalités, commun aux jeux de quiz. */
export function useQuizRun(onFinish: (r: GameResult) => void) {
  const [started, setStarted] = useState(false)
  const [done, setDone] = useState(false)
  const [errors, setErrors] = useState(0)
  const errRef = useRef(0)
  const [flash, setFlash] = useState<{ id: number; ok: boolean; text: string } | null>(null)
  const { ms, read } = useStopwatch(started && !done)

  function miss(text = `+${QUIZ_PENALTY_MS / 1000} s`) {
    errRef.current += 1
    setErrors(errRef.current)
    setFlash({ id: Date.now(), ok: false, text })
  }
  function good(text = 'Juste') {
    setFlash({ id: Date.now(), ok: true, text })
  }
  function finish() {
    if (done) return
    setDone(true)
    const value = Math.round(read()) + errRef.current * QUIZ_PENALTY_MS
    onFinish({ value, won: errRef.current <= QUIZ_MAX_ERRORS })
  }

  const bar = (progress: number, label: string) => (
    <>
      <div className="game__bar">
        <span className="game__chip">{label}</span>
        <span className="game__chip">{formatSeconds(ms)}</span>
        <span className="game__chip game__chip--pen" aria-label="Pénalités">+{(errors * QUIZ_PENALTY_MS) / 1000} s</span>
      </div>
      <div className="game__progress"><i style={{ width: `${progress * 100}%` }} /></div>
      {flash && <span key={flash.id} className={'game__flash' + (flash.ok ? ' is-ok' : '')}>{flash.text}</span>}
    </>
  )

  return { started, start: () => setStarted(true), done, errors, miss, good, finish, bar }
}

export function QuizIntro({ theme, prompt, onStart }: { theme: string; prompt: string; onStart: () => void }) {
  return (
    <div className="game game__panel game__start">
      <span className="hero__tag quiz__tag">Thème du jour</span>
      <p className="title title--sm" style={{ margin: 0 }}>{theme}</p>
      <p className="muted">{prompt}</p>
      <button className="btn btn--grad" onClick={onStart}>Commencer</button>
    </div>
  )
}

export const quizWinRule = `Au plus ${QUIZ_MAX_ERRORS} erreur (chaque erreur ajoute ${QUIZ_PENALTY_MS / 1000} s au chrono)`
