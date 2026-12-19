import { useMemo, useState } from 'react'
import type { GameProps } from '../types'
import { rng } from '../../lib/random'
import { CLASSIFY_SETS, shuffle } from './content'
import { QuizIntro, useQuizRun } from './useQuizRun'
import '../common.css'
import './quiz.css'

export default function Tri({ seed, onFinish }: GameProps) {
  const { set, items } = useMemo(() => {
    const r = rng(seed ^ 0x7a1)
    const set = CLASSIFY_SETS[Math.floor(r() * CLASSIFY_SETS.length)]
    return { set, items: shuffle(set.items, r) }
  }, [seed])
  const run = useQuizRun(onFinish)
  const [i, setI] = useState(0)

  if (!run.started) return <QuizIntro theme={set.theme} prompt={set.prompt} onStart={run.start} />

  function pick(cat: string) {
    if (run.done) return
    const [, answer] = items[i]
    if (cat === answer) run.good()
    else run.miss(`Réponse : ${answer}`)
    if (i + 1 >= items.length) { setI(i + 1); run.finish() } else setI(i + 1)
  }

  return (
    <div className="game">
      {run.bar(i / items.length, `${Math.min(i + 1, items.length)} / ${items.length}`)}
      <p className="quiz__prompt">{set.prompt}</p>
      <div key={i} className="game__panel quiz__card">{i < items.length ? items[i][0] : 'Terminé'}</div>
      <div className="quiz__choices">
        {set.cats.map((c) => (
          <button key={c} className="quiz__btn" onClick={() => pick(c)} disabled={run.done}>{c}</button>
        ))}
      </div>
    </div>
  )
}
