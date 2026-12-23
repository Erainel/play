import { useEffect, useMemo, useRef, useState } from 'react'
import type { GameProps } from '../types'
import type { Character } from '../../lib/data'
import { rng } from '../../lib/random'
import { Avatar } from '../../components/Avatar'
import { PENALTY_SHOTS, PENALTY_WIN } from './def'
import '../common.css'
import './penalty.css'

type Phase = 'intro' | 'power' | 'aim' | 'shot' | 'done'
type Outcome = 'but' | 'arret' | 'cote' | 'dessus'

/** Qualité d'un arrêt de curseur : 1 au centre (vert), 0 aux extrémités (rouge). */
export function quality(pos: number) {
  return Math.max(0, 1 - Math.abs(pos - 0.5) * 2)
}

/** Probabilité de but : 95 % si les deux curseurs sont parfaitement centrés. */
export function goalChance(power: number, aim: number) {
  return 0.05 + 0.9 * Math.pow(quality(power) * quality(aim), 0.8)
}

/** Position d'un curseur qui fait l'aller-retour sur la barre (0 → 1 → 0) à vitesse constante. */
export function oscillate(t: number, period: number, phase: number) {
  const u = (((t / period) + phase) % 1 + 1) % 1
  return u < 0.5 ? u * 2 : 2 - u * 2
}

function Face({ character, size, label }: { character: Character | null; size: number; label: string }) {
  if (character) return <Avatar character={character} size={size} />
  return <span className="avatar penalty__anon" style={{ width: size, height: size, fontSize: size * 0.3 }}>{label}</span>
}

interface Shot { outcome: Outcome; ballX: number; ballY: number; keeperX: number }

export default function Penalty({ seed, character, characters, onFinish }: GameProps) {
  // Même gardien et mêmes vitesses de curseur pour tout le monde ce jour-là.
  const setup = useMemo(() => {
    const r = rng(seed ^ 0x9e1)
    const others = characters.filter((c) => c.id !== character?.id)
    const keeper = others.length ? others[Math.floor(r() * others.length)] : null
    const shots = Array.from({ length: PENALTY_SHOTS }, (_, i) => ({
      powerPeriod: 1300 - i * 90 + r() * 200,
      aimPeriod: 1100 - i * 80 + r() * 200,
      phase: r(),
      keeperGuess: r(),
    }))
    return { keeper, shots }
  }, [seed, characters, character])
  // Part de chance tirée à nouveau à chaque partie : un tir n'est jamais perdu d'avance.
  const rolls = useMemo(() => Array.from({ length: PENALTY_SHOTS }, () => Math.random()), [])

  const [phase, setPhase] = useState<Phase>('intro')
  const [i, setI] = useState(0)
  const cursorEl = useRef<HTMLSpanElement>(null)
  const [power, setPower] = useState<number | null>(null)
  const [aim, setAim] = useState<number | null>(null)
  const [results, setResults] = useState<boolean[]>([])
  const [shot, setShot] = useState<Shot | null>(null)
  const [flying, setFlying] = useState(false)
  const t0 = useRef(0)
  const timers = useRef<number[]>([])
  const finishRef = useRef(onFinish)
  useEffect(() => { finishRef.current = onFinish }, [onFinish])
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])

  // Position du curseur actif à un instant donné : l'affichage et l'arrêt utilisent le même calcul.
  const cursorAt = (now: number) => {
    const cfg = setup.shots[i]
    return phase === 'power' ? oscillate(now - t0.current, cfg.powerPeriod, cfg.phase) : oscillate(now - t0.current, cfg.aimPeriod, cfg.phase + 0.37)
  }
  const cursorAtRef = useRef(cursorAt)
  cursorAtRef.current = cursorAt

  // Animation du curseur actif : on déplace l'élément directement, sans re-rendu React à chaque image.
  useEffect(() => {
    if (phase !== 'power' && phase !== 'aim') return
    t0.current = performance.now()
    if (cursorEl.current) cursorEl.current.style.left = `${cursorAtRef.current(t0.current) * 100}%`
    let raf = 0
    const tick = (now: number) => {
      const el = cursorEl.current
      if (el) el.style.left = `${cursorAtRef.current(now) * 100}%`
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [phase, i, setup])

  function later(fn: () => void, ms: number) {
    timers.current.push(window.setTimeout(fn, ms))
  }

  function shoot(p: number, a: number) {
    const cfg = setup.shots[i]
    const goal = rolls[i] < goalChance(p, a)
    const side = a < 0.5 ? -1 : 1 // gauche / droite selon la précision
    let outcome: Outcome = 'but'
    if (!goal) outcome = quality(a) < 0.2 ? 'cote' : p > 0.85 ? 'dessus' : 'arret'
    // Coordonnées en % de la scène ; le but va de 14 % à 86 % en largeur.
    const spread = Math.min(1, Math.abs(a - 0.5) * 2)
    const ballX = outcome === 'cote' ? 50 + side * 44 : 50 + side * (10 + 24 * spread)
    const ballY = outcome === 'dessus' ? 2 : 13 + (1 - quality(p)) * 6 + cfg.keeperGuess * 10
    const keeperX = outcome === 'arret' ? ballX : outcome === 'but' ? 50 - side * (8 + 16 * cfg.keeperGuess) : 50 + (cfg.keeperGuess - 0.5) * 30
    setShot({ outcome, ballX, ballY, keeperX })
    setPhase('shot')
    setFlying(false)
    requestAnimationFrame(() => requestAnimationFrame(() => setFlying(true)))
    const next = [...results, goal]
    later(() => {
      setResults(next)
    }, 650)
    later(() => {
      if (next.length >= PENALTY_SHOTS) {
        setPhase('done')
        const goals = next.filter(Boolean).length
        finishRef.current({ value: goals, won: goals >= PENALTY_WIN })
      } else {
        setI(i + 1)
        setPower(null)
        setAim(null)
        setShot(null)
        setFlying(false)
        setPhase('power')
      }
    }, 1900)
  }

  // Arrêt à l'instant exact de l'appui (horodatage de l'événement), pas à la dernière image affichée.
  function stop(at: number) {
    if (phase !== 'power' && phase !== 'aim') return
    const pos = cursorAtRef.current(Math.min(at, performance.now()))
    if (cursorEl.current) cursorEl.current.style.left = `${pos * 100}%`
    if (phase === 'power') {
      setPower(pos)
      setPhase('aim')
    } else {
      setAim(pos)
      shoot(power ?? 0.5, pos)
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.code === 'Space' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); stop(e.timeStamp) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const goals = results.filter(Boolean).length
  const label: Record<Outcome, string> = { but: 'BUT !', arret: 'Arrêté !', cote: 'À côté…', dessus: 'Au-dessus…' }

  const bar = (title: string, value: number | null, active: boolean) => (
    <div className={'penalty__bar' + (active ? ' is-active' : '')}>
      <div className="penalty__barhead"><span>{title}</span>{value !== null && <span className="penalty__q">{Math.round(quality(value) * 100)} %</span>}</div>
      <div className="penalty__track">
        <span className="penalty__cursor" ref={active ? cursorEl : undefined} style={{ left: active ? undefined : `${(value ?? 0.5) * 100}%`, opacity: value !== null || active ? 1 : 0.25 }} />
      </div>
    </div>
  )

  return (
    <div className="game penalty">
      <div className="game__bar">
        <span className="penalty__pips" aria-label={`Tir ${Math.min(i + 1, PENALTY_SHOTS)} sur ${PENALTY_SHOTS}`}>
          {Array.from({ length: PENALTY_SHOTS }, (_, k) => (
            <span key={k} className={'penalty__pip' + (k < results.length ? (results[k] ? ' is-goal' : ' is-miss') : k === i ? ' is-current' : '')}>
              {k < results.length ? (results[k] ? '✓' : '✕') : ''}
            </span>
          ))}
        </span>
        <span className="game__chip">{goals} but{goals > 1 ? 's' : ''}</span>
      </div>

      <div className="penalty__pitch">
        <div className="penalty__goal"><div className="penalty__net" /></div>
        <div
          className={'penalty__keeper' + (flying ? ' is-diving' : '')}
          style={{ left: `${flying && shot ? shot.keeperX : 50}%`, transform: `translateX(-50%) rotate(${flying && shot ? (shot.keeperX - 50) * 1.6 : 0}deg)` }}
        >
          <Face character={setup.keeper} size={44} label="G" />
          <span className="penalty__jersey penalty__jersey--keeper" />
        </div>
        <span
          className={'penalty__ball' + (flying ? ' is-flying' : '')}
          style={flying && shot ? { left: `${shot.ballX}%`, top: `${shot.ballY}%`, transform: 'translate(-50%, -50%) scale(0.62)' } : undefined}
        />
        <div className="penalty__shooter">
          <Face character={character} size={50} label="Vous" />
          <span className="penalty__jersey" />
        </div>
        {phase === 'shot' && shot && results.length > i && (
          <span className={'penalty__result' + (shot.outcome === 'but' ? ' is-goal' : '')}>{label[shot.outcome]}</span>
        )}
        {phase === 'intro' && (
          <div className="stage__overlay">
            <p className="strong" style={{ color: '#fff', margin: 0 }}>
              {character ? character.name : 'Vous'} face à {setup.keeper ? setup.keeper.name : 'un gardien mystère'}
            </p>
            <p className="stage__keys">Stoppez chaque curseur dans le vert. Objectif : {PENALTY_WIN} buts sur {PENALTY_SHOTS}.</p>
            <button className="btn btn--grad" onClick={() => setPhase('power')}>Commencer</button>
          </div>
        )}
      </div>

      {bar('Puissance', power, phase === 'power')}
      {bar('Précision', aim, phase === 'aim')}

      <button className="btn btn--grad penalty__stop" onPointerDown={(e) => { e.preventDefault(); stop(e.timeStamp) }} onContextMenu={(e) => e.preventDefault()} disabled={phase !== 'power' && phase !== 'aim'}>
        {phase === 'aim' ? 'Tirer !' : 'Stop'}
      </button>
    </div>
  )
}
