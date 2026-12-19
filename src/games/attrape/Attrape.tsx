import { useEffect, useMemo, useRef, useState } from 'react'
import type { GameProps } from '../types'
import type { Character } from '../../lib/data'
import { rng } from '../../lib/random'
import { Avatar } from '../../components/Avatar'
import { formatPoints } from '../format'
import { ATTRAPE_DURATION_MS, ATTRAPE_HIT, ATTRAPE_MISS, ATTRAPE_WIN } from './def'
import '../common.css'
import './attrape.css'

const HOLES = 9

interface Pop { id: number; at: number; life: number; hole: number; target: boolean; decoy: number }

/** Même enchaînement d'apparitions pour tout le monde ce jour-là. */
export function makePlan(seed: number, decoys: number): Pop[] {
  const r = rng(seed)
  const busy = Array<number>(HOLES).fill(0)
  const plan: Pop[] = []
  let t = 500
  let id = 0
  while (t < ATTRAPE_DURATION_MS - 400) {
    const k = t / ATTRAPE_DURATION_MS // 0 → 1 : ça accélère
    const life = Math.round(1150 - 500 * k)
    const free = busy.map((b, h) => (b <= t ? h : -1)).filter((h) => h >= 0)
    if (free.length) {
      const hole = free[Math.floor(r() * free.length)]
      plan.push({ id: id++, at: t, life, hole, target: r() < 0.45, decoy: Math.floor(r() * Math.max(decoys, 1)) })
      busy[hole] = t + life + 150
    }
    t += Math.round(720 - 330 * k + r() * 160)
  }
  return plan
}

function Face({ character }: { character: Character | null }) {
  return character ? <Avatar character={character} size={64} /> : <span className="attrape__bull" aria-hidden="true" />
}

export default function Attrape({ seed, character, characters, onFinish }: GameProps) {
  const decoys = useMemo(() => {
    const others = characters.filter((c) => c.id !== character?.id)
    return others.length ? others : [{ id: 99, name: '?', photoUrl: null, unlockAfterDays: 0 }]
  }, [characters, character])
  const plan = useMemo(() => makePlan(seed, decoys.length), [seed, decoys.length])

  const [started, setStarted] = useState(false)
  const [now, setNow] = useState(0)
  const [score, setScore] = useState(0)
  const [hit, setHit] = useState<Record<number, 'good' | 'bad'>>({})
  const t0 = useRef(0)
  const scoreRef = useRef(0)
  const finished = useRef(false)
  const finishRef = useRef(onFinish)
  useEffect(() => { finishRef.current = onFinish }, [onFinish])

  useEffect(() => {
    if (!started) return
    t0.current = performance.now()
    let raf = 0
    const loop = () => {
      const t = performance.now() - t0.current
      setNow(t)
      if (t >= ATTRAPE_DURATION_MS) {
        if (!finished.current) {
          finished.current = true
          finishRef.current({ value: scoreRef.current, won: scoreRef.current >= ATTRAPE_WIN })
        }
        return
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [started])

  function tap(p: Pop) {
    if (hit[p.id] || finished.current) return
    const delta = p.target ? ATTRAPE_HIT : ATTRAPE_MISS
    scoreRef.current += delta
    setScore(scoreRef.current)
    setHit((h) => ({ ...h, [p.id]: p.target ? 'good' : 'bad' }))
  }

  if (!started) {
    return (
      <div className="game game__panel game__start">
        <p className="muted small">Votre cible</p>
        <span className="attrape__goal"><Face character={character} /></span>
        <p className="strong">{character ? character.name : 'La cible'} · objectif {formatPoints(ATTRAPE_WIN)}</p>
        <button className="btn btn--grad" onClick={() => setStarted(true)}>Commencer</button>
      </div>
    )
  }

  const left = Math.max(0, ATTRAPE_DURATION_MS - now)
  const visible = plan.filter((p) => now >= p.at && now < p.at + p.life + (hit[p.id] ? 250 : 0))
  const byHole = new Map(visible.map((p) => [p.hole, p]))

  return (
    <div className="game attrape">
      <div className="game__bar">
        <span className="game__chip attrape__mini"><Face character={character} /></span>
        <span className="game__chip">{Math.ceil(left / 1000)} s</span>
        <span className="game__chip">{formatPoints(score)}</span>
      </div>
      <div className="game__progress"><i style={{ width: `${(left / ATTRAPE_DURATION_MS) * 100}%` }} /></div>
      <div className="attrape__grid">
        {Array.from({ length: HOLES }, (_, h) => {
          const p = byHole.get(h)
          const state = p ? hit[p.id] : undefined
          return (
            <div key={h} className="attrape__hole">
              {p && (
                <button
                  key={p.id}
                  className={'attrape__head' + (state ? ` is-${state}` : '')}
                  onPointerDown={() => tap(p)}
                  aria-label={p.target ? 'Votre personnage' : 'Un autre personnage'}
                >
                  <Face character={p.target ? character : decoys[p.decoy]} />
                  {state && <span className="attrape__delta">{state === 'good' ? `+${ATTRAPE_HIT}` : ATTRAPE_MISS}</span>}
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
