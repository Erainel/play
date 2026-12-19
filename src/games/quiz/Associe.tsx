import { useMemo, useState } from 'react'
import type { GameProps } from '../types'
import { rng } from '../../lib/random'
import { MATCH_SETS, shuffle } from './content'
import { QuizIntro, useQuizRun } from './useQuizRun'
import '../common.css'
import './quiz.css'

export default function Associe({ seed, onFinish }: GameProps) {
  const { set, lefts, rights } = useMemo(() => {
    const r = rng(seed ^ 0x3c5)
    const set = MATCH_SETS[Math.floor(r() * MATCH_SETS.length)]
    const idx = set.pairs.map((_, k) => k)
    return { set, lefts: shuffle(idx, r), rights: shuffle(idx, r) }
  }, [seed])
  const run = useQuizRun(onFinish)
  const [sel, setSel] = useState<number | null>(null)
  const [matched, setMatched] = useState<Set<number>>(new Set())
  const [shake, setShake] = useState<number | null>(null)

  if (!run.started) return <QuizIntro theme={set.theme} prompt={set.prompt} onStart={run.start} />

  function pickRight(k: number) {
    if (sel === null || matched.has(k) || run.done) return
    if (k === sel) {
      const next = new Set(matched).add(k)
      setMatched(next)
      run.good()
      if (next.size === set.pairs.length) run.finish()
    } else {
      run.miss()
      setShake(k)
    }
    setSel(null)
  }

  return (
    <div className="game">
      {run.bar(matched.size / set.pairs.length, `${matched.size} / ${set.pairs.length}`)}
      <p className="quiz__prompt">{sel === null ? 'Touchez un terme à gauche…' : '…puis sa définition à droite.'}</p>
      <div className="quiz__cols">
        <div className="quiz__col">
          {lefts.map((k) => (
            <button key={k} className={'quiz__btn' + (matched.has(k) ? ' is-done' : sel === k ? ' is-sel' : '')} disabled={matched.has(k)} onClick={() => setSel(k)} aria-pressed={sel === k}>
              {set.pairs[k][0]}
            </button>
          ))}
        </div>
        <div className="quiz__col">
          {rights.map((k) => (
            <button
              key={k}
              className={'quiz__btn' + (matched.has(k) ? ' is-done' : '') + (shake === k ? ' shake' : '')}
              disabled={matched.has(k)}
              onClick={() => pickRight(k)}
              onAnimationEnd={() => setShake(null)}
            >
              {set.pairs[k][1]}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
