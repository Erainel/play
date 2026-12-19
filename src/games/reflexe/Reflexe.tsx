import { useEffect, useMemo, useRef, useState } from 'react'
import type { GameProps } from '../types'
import { rng } from '../../lib/random'
import { WIN_THRESHOLD_MS } from './def'
import { Avatar } from '../../components/Avatar'
import './reflexe.css'

const ROUNDS = 5
const PENALTY_MS = 1000

type Phase = 'ready' | 'waiting' | 'go' | 'early' | 'done'

export default function Reflexe({ seed, character, onFinish }: GameProps) {
  // Même suite de délais et de positions pour tout le monde ce jour-là.
  const plan = useMemo(() => {
    const r = rng(seed)
    return Array.from({ length: ROUNDS }, () => ({ delay: 1200 + r() * 2600, x: 15 + r() * 70, y: 15 + r() * 70 }))
  }, [seed])

  const [round, setRound] = useState(0)
  const [phase, setPhase] = useState<Phase>('ready')
  const [times, setTimes] = useState<number[]>([])
  const shownAt = useRef(0)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  function startRound() {
    setPhase('waiting')
    timer.current = window.setTimeout(() => {
      shownAt.current = performance.now()
      setPhase('go')
    }, plan[round].delay)
  }

  function record(ms: number) {
    const next = [...times, ms]
    setTimes(next)
    if (next.length >= ROUNDS) {
      setPhase('done')
      const avg = Math.round(next.reduce((a, b) => a + b, 0) / next.length)
      onFinish({ value: avg, won: avg <= WIN_THRESHOLD_MS })
    } else {
      setRound(round + 1)
    }
  }

  function onAreaDown() {
    if (phase === 'waiting') {
      window.clearTimeout(timer.current)
      setPhase('early')
    }
  }

  function onTargetDown(e: React.PointerEvent) {
    e.stopPropagation()
    if (phase !== 'go') return
    const ms = Math.round(performance.now() - shownAt.current)
    setPhase('ready')
    record(ms)
  }

  function afterEarly() {
    setPhase('ready')
    record(PENALTY_MS)
  }

  const last = times[times.length - 1]

  return (
    <div className="reflexe">
      <div className="reflexe__rounds" aria-label={`Manche ${Math.min(round + 1, ROUNDS)} sur ${ROUNDS}`}>
        {Array.from({ length: ROUNDS }, (_, i) => (
          <span key={i} className={'reflexe__pip' + (i < times.length ? ' is-done' : i === round ? ' is-current' : '')} />
        ))}
      </div>

      <div className={'reflexe__area is-' + phase} onPointerDown={onAreaDown}>
        {phase === 'ready' && (
          <div className="reflexe__center">
            {last !== undefined && <p className="reflexe__last">{last >= PENALTY_MS ? 'Trop tôt : +1 s' : `${last} ms`}</p>}
            <button className="btn btn--grad" onClick={startRound}>
              {times.length === 0 ? 'Commencer' : `Manche ${round + 1}`}
            </button>
          </div>
        )}
        {phase === 'waiting' && <p className="reflexe__hint">Attendez la cible…</p>}
        {phase === 'early' && (
          <div className="reflexe__center">
            <p className="reflexe__last">Trop tôt&#160;!</p>
            <button className="btn btn--grad" onClick={afterEarly}>Continuer (+1 s)</button>
          </div>
        )}
        {phase === 'go' && (
          <button
            className="reflexe__target"
            style={{ left: `${plan[round].x}%`, top: `${plan[round].y}%` }}
            onPointerDown={onTargetDown}
            aria-label="Cible : touchez maintenant"
          >
            {character ? <Avatar character={character} size={76} /> : <span className="reflexe__bull" aria-hidden="true" />}
          </button>
        )}
        {phase === 'done' && <p className="reflexe__hint">Terminé</p>}
      </div>
    </div>
  )
}
