import { useMemo, useState } from 'react'
import type { GameProps } from '../types'
import { rng } from '../../lib/random'
import { ORDER_SETS, shuffle } from './content'
import { QuizIntro, useQuizRun } from './useQuizRun'
import '../common.css'
import './quiz.css'

export default function Ordre({ seed, onFinish }: GameProps) {
  const { set, order } = useMemo(() => {
    const r = rng(seed ^ 0x51e)
    const set = ORDER_SETS[Math.floor(r() * ORDER_SETS.length)]
    let order = shuffle(set.steps.map((_, k) => k), r)
    if (order.every((x, k) => x === k)) order = order.reverse()
    return { set, order }
  }, [seed])
  const run = useQuizRun(onFinish)
  const [placed, setPlaced] = useState(0)
  const [shake, setShake] = useState<number | null>(null)

  if (!run.started) return <QuizIntro theme={set.theme} prompt={set.prompt} onStart={run.start} />

  function pick(k: number) {
    if (run.done || k < placed) return
    if (k === placed) {
      run.good(`Étape ${k + 1}`)
      setPlaced(placed + 1)
      if (placed + 1 === set.steps.length) run.finish()
    } else {
      run.miss()
      setShake(k)
    }
  }

  return (
    <div className="game">
      {run.bar(placed / set.steps.length, `${placed} / ${set.steps.length}`)}
      <p className="quiz__prompt">{set.prompt}</p>
      {placed > 0 && (
        <ol className="quiz__placed">
          {set.steps.slice(0, placed).map((s, k) => (
            <li key={k}><span className="quiz__n">{k + 1}</span>{s}</li>
          ))}
        </ol>
      )}
      <div className="quiz__list">
        {order.filter((k) => k >= placed).map((k) => (
          <button key={k} className={'quiz__btn' + (shake === k ? ' shake' : '')} onClick={() => pick(k)} onAnimationEnd={() => setShake(null)}>
            {set.steps[k]}
          </button>
        ))}
      </div>
    </div>
  )
}
