// Ascension glacée : le lanceur rebondit sur un trampoline et plante des piolets dans le mur de glace ;
// le grimpeur saute de piolet en piolet s'ils ne sont pas trop espacés.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { GameProps } from '../types'
import { clamp, faceSprite, panel, useLoop } from '../canvas'
import { star } from '../decor'
import { BASE_BELOW, FLIGHT, MIN_GAP, PERFECT_GAP, PICKS, REACH, TIME_LIMIT, bounceDuration, bounceHeight, judge, newApex, type Verdict } from './logic'
import { PIOLETS_WIN } from './def'
import '../common.css'

const W = 720, H = 900, S = 60
const FOOT_Y = 640 // hauteur à l'écran de la prise du grimpeur
const WALL_X = 455, THROW_X = 165, CLIMB_X = WALL_X + 42
/** Hauteur de la première prise (main du grimpeur au départ, pieds au sol) : les scores se comptent à partir d'elle. */
const START = 2
const HAND = START * S
const FONT = '"Plus Jakarta Sans", system-ui, sans-serif'
const MSG: Record<Verdict, string[]> = {
  perfect: ['Parfait !', 'Saut de géant !', 'Pile à portée !'],
  ok: ['Bien planté', 'Ça grimpe !', 'Une prise de plus'],
  far: ['Trop loin !', 'Hors de portée…', "Il n'y arrive pas !"],
  low: ['Trop bas !', 'Piolet inutile', 'Il est déjà plus haut'],
}
const pickOf = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
type Mode = 'intro' | 'play' | 'end'
interface Pick { y: number; ok: boolean; t: number }
interface Flying { y: number; t: number; verdict: Verdict; gap: number }

export default function Piolets({ character, characters, onFinish }: GameProps) {
  // Grimpeur tiré au hasard parmi les autres personnages, à chaque partie.
  const climber = useMemo(() => {
    const others = characters.filter((c) => c.id !== character?.id)
    return others.length ? others[Math.floor(Math.random() * others.length)] : null
  }, [characters, character])
  const faces = useMemo(() => ({ thrower: faceSprite(character), climber: faceSprite(climber) }), [character, climber])
  const cv = useRef<HTMLCanvasElement>(null)
  const finishRef = useRef(onFinish)
  finishRef.current = onFinish
  const st = useRef({
    mode: 'intro' as Mode, t: 0, left: PICKS, time: TIME_LIMIT,
    climb: START, climbFrom: START, climbAt: -1, camY: START, base: START - BASE_BELOW,
    apex: newApex(Math.random), bounceAt: performance.now(),
    picks: [] as Pick[], flying: null as Flying | null, throwAt: -1,
    msg: null as null | { t: string; k: number; good: boolean }, failAt: -1, endAt: -1,
    sparks: [] as { x: number; y: number; vx: number; vy: number; life: number }[],
    flakes: Array.from({ length: 50 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2.2 + 0.8, s: Math.random() * 25 + 15 })),
  })
  const [mode, setModeState] = useState<Mode>('intro')
  const [busy, setBusy] = useState(false)
  const setMode = (m: Mode) => { st.current.mode = m; setModeState(m) }

  /** Hauteur (m) du lanceur à l'instant ts (horodatage d'événement). */
  const throwerAt = (ts: number) => {
    const s = st.current
    return s.base + bounceHeight(s.apex, clamp((ts - s.bounceAt) / 1000, 0, bounceDuration(s.apex)))
  }

  const start = () => {
    const s = st.current
    s.bounceAt = performance.now(); s.apex = newApex(Math.random)
    setMode('play')
  }

  const canThrow = () => { const s = st.current; return s.mode === 'play' && !s.flying && s.climbAt < 0 && s.failAt < 0 && s.left > 0 && s.time > 0 }

  const throwPick = (ts: number) => {
    const s = st.current
    if (!canThrow()) return
    // Le piolet est planté à la hauteur où se trouvait le lanceur au moment exact du toucher.
    const y = throwerAt(ts)
    const gap = y - s.climb
    s.left--
    s.throwAt = s.t
    s.flying = { y, t: 0, verdict: judge(gap), gap }
    setBusy(true)
  }

  useEffect(() => {
    const down = (e: KeyboardEvent) => { if (e.code === 'Space' && st.current.mode === 'play') { e.preventDefault(); throwPick(e.timeStamp) } }
    addEventListener('keydown', down)
    return () => removeEventListener('keydown', down)
  }, [])

  function finish() {
    const s = st.current
    if (s.mode !== 'play') return
    s.endAt = s.t
    setMode('end')
    const value = Math.round((s.climb - START) * 10) / 10
    window.setTimeout(() => finishRef.current({ value, won: value >= PIOLETS_WIN }), 2400)
  }

  function update(dt: number) {
    const s = st.current
    s.t += dt
    for (const f of s.flakes) { f.y += f.s * dt; f.x += Math.sin(s.t + f.r * 3) * 6 * dt; if (f.y > H) { f.y = -4; f.x = Math.random() * W } }
    const now = performance.now()
    // Rebonds du lanceur : chaque rebond a sa propre hauteur.
    while (now - s.bounceAt >= bounceDuration(s.apex) * 1000) { s.bounceAt += bounceDuration(s.apex) * 1000; s.apex = newApex(Math.random) }
    if (s.mode === 'play' && s.time > 0) s.time = Math.max(0, s.time - dt)

    if (s.flying) {
      s.flying.t += dt
      if (s.flying.t >= FLIGHT) {
        const f = s.flying
        s.flying = null
        const good = f.verdict === 'ok' || f.verdict === 'perfect'
        s.picks.push({ y: f.y, ok: good, t: s.t })
        s.msg = { t: pickOf(MSG[f.verdict]), k: 1.3, good }
        for (let i = 0; i < 12; i++) s.sparks.push({ x: WALL_X, y: f.y, vx: -Math.random() * 3, vy: (Math.random() - 0.5) * 4, life: 0.5 + Math.random() * 0.3 })
        if (good) { s.climbFrom = s.climb; s.climbAt = s.t; s.climb = f.y } else { s.failAt = s.t }
      }
    }
    // Saut du grimpeur vers le nouveau piolet.
    if (s.climbAt >= 0 && s.t - s.climbAt > 0.5) { s.climbAt = -1; setBusy(false) }
    if (s.failAt >= 0 && s.t - s.failAt > 0.6) { s.failAt = -1; setBusy(false) }
    // Le trampoline et la caméra suivent le grimpeur.
    const shown = shownClimb()
    s.base += (shown - BASE_BELOW - s.base) * Math.min(1, dt * 6)
    s.camY += (shown - s.camY) * Math.min(1, dt * 5)
    if (s.msg && (s.msg.k -= dt) <= 0) s.msg = null
    for (const p of s.sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 6 * dt; p.life -= dt }
    s.sparks = s.sparks.filter((p) => p.life > 0)
    if (s.mode === 'play' && !s.flying && s.climbAt < 0 && s.failAt < 0 && (s.left === 0 || s.time === 0)) finish()
  }

  /** Hauteur affichée du grimpeur (animée pendant le saut). */
  function shownClimb() {
    const s = st.current
    if (s.climbAt < 0) return s.climb
    const k = clamp((s.t - s.climbAt) / 0.45, 0, 1)
    return s.climbFrom + (s.climb - s.climbFrom) * (1 - Math.pow(1 - k, 3))
  }

  function draw() {
    const ctx = cv.current?.getContext('2d')
    if (!ctx) return
    const s = st.current
    const SY = (m: number) => FOOT_Y - (m - s.camY) * S
    // Ciel de nuit, aurore, montagnes lointaines.
    const g = ctx.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, '#130835'); g.addColorStop(0.55, '#250F6B'); g.addColorStop(1, '#451DC7')
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#fff'
    for (let i = 0; i < 46; i++) { const x = (i * 157) % W, y = ((i * 97 + s.camY * 6) % H + H) % H; ctx.globalAlpha = 0.35 + 0.4 * Math.sin(s.t * 2 + i); ctx.fillRect(x, y, 3, 3) }
    ctx.globalAlpha = 1
    for (let k = 0; k < 2; k++) {
      const base = 120 + k * 60 + ((s.camY * 4) % 60)
      ctx.beginPath(); ctx.moveTo(0, base)
      for (let x = 0; x <= W; x += 40) ctx.lineTo(x, base + Math.sin(x / 150 + s.t * 0.5 + k) * 24)
      ctx.lineTo(W, base + 100); ctx.lineTo(0, base + 100); ctx.closePath()
      const a = ctx.createLinearGradient(0, base - 30, 0, base + 100)
      const col = k ? '210,60,170' : '4,240,150'
      a.addColorStop(0, `rgba(${col},0)`); a.addColorStop(0.4, `rgba(${col},.16)`); a.addColorStop(1, `rgba(${col},0)`)
      ctx.fillStyle = a; ctx.fill()
    }
    // Montagnes : défilent lentement quand on monte.
    const my = FOOT_Y + 240 + s.camY * 10
    ctx.fillStyle = 'rgba(137,107,233,.45)'
    for (let i = 0; i < 4; i++) { const x = i * 220 - 40; ctx.beginPath(); ctx.moveTo(x - 160, my); ctx.lineTo(x, my - 190 - (i % 2) * 60); ctx.lineTo(x + 160, my); ctx.fill() }
    // Sol enneigé (visible au départ).
    const gy = SY(0)
    if (gy < H + 40) {
      ctx.fillStyle = '#E9E4FB'; ctx.fillRect(0, gy, W, H)
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, gy)
      for (let x = 0; x <= W; x += 60) ctx.lineTo(x, gy - 8 + Math.sin(x / 90) * 6)
      ctx.lineTo(W, gy + 30); ctx.lineTo(0, gy + 30); ctx.fill()
      for (const [x, sz] of [[60, 1], [300, 0.8], [395, 0.7]] as const) tree(ctx, x, gy + 4, sz, s.t)
    }

    drawWall(ctx, SY, s.camY, s.t)
    // Zone atteignable par le grimpeur : verte, plus vive pour un saut parfait.
    const shown = shownClimb()
    if (s.mode === 'play') {
      const top = SY(shown + REACH), low = SY(shown + MIN_GAP), perf = SY(shown + PERFECT_GAP)
      ctx.fillStyle = 'rgba(2,160,80,.32)'; ctx.fillRect(WALL_X, top, W - WALL_X, low - top)
      ctx.fillStyle = 'rgba(2,160,80,.5)'; ctx.fillRect(WALL_X, top, W - WALL_X, perf - top)
      ctx.strokeStyle = '#027835'; ctx.lineWidth = 4
      ctx.beginPath(); ctx.moveTo(WALL_X, top); ctx.lineTo(W, top); ctx.moveTo(WALL_X, low); ctx.lineTo(W, low); ctx.stroke()
      ctx.fillStyle = 'rgba(19,8,53,.6)'; ctx.beginPath(); ctx.roundRect(WALL_X + 70, top + 6, 150, 30, 8); ctx.fill()
      ctx.fillStyle = '#04F06A'; ctx.font = `800 19px ${FONT}`; ctx.fillText('zone de prise', WALL_X + 84, top + 28)
    }
    // Piolets plantés.
    s.picks.forEach((p) => drawPick(ctx, WALL_X, SY(p.y), p.ok, clamp((s.t - p.t) * 8, 0, 1)))

    // Tour d'échafaudage et trampoline, lanceur.
    const by = SY(s.base)
    ctx.strokeStyle = '#7A4A24'; ctx.lineWidth = 8
    for (const x of [THROW_X - 70, THROW_X + 70]) { ctx.beginPath(); ctx.moveTo(x, by + 10); ctx.lineTo(x, H + 20); ctx.stroke() }
    ctx.lineWidth = 5
    for (let y = by + 60; y < H + 80; y += 80) { ctx.beginPath(); ctx.moveTo(THROW_X - 70, y); ctx.lineTo(THROW_X + 70, y + 60); ctx.moveTo(THROW_X + 70, y); ctx.lineTo(THROW_X - 70, y + 60); ctx.stroke() }
    const now = performance.now()
    const h = bounceHeight(s.apex, clamp((now - s.bounceAt) / 1000, 0, bounceDuration(s.apex)))
    const squash = h < 0.35 ? (0.35 - h) * 40 : 0
    trampoline(ctx, THROW_X, by, squash)
    const ty = SY(s.base + h)
    // Ligne de visée : où le piolet se planterait maintenant.
    if (s.mode === 'play' && canThrow()) {
      const gap = s.base + h - s.climb, v = judge(gap)
      ctx.strokeStyle = v === 'far' ? 'rgba(255,120,140,.75)' : v === 'low' ? 'rgba(255,255,255,.35)' : 'rgba(4,240,106,.95)'
      ctx.lineWidth = 3; ctx.setLineDash([10, 10])
      ctx.beginPath(); ctx.moveTo(THROW_X + 40, ty); ctx.lineTo(WALL_X, ty); ctx.stroke(); ctx.setLineDash([])
    }
    const throwK = s.throwAt >= 0 ? clamp((s.t - s.throwAt) / 0.25, 0, 1) : 1
    drawThrower(ctx, THROW_X, ty, faces.thrower, throwK, s.left > 0 || !!s.flying)
    // Piolet en vol.
    if (s.flying) {
      const k = s.flying.t / FLIGHT
      const x = THROW_X + 50 + (WALL_X - THROW_X - 50) * k
      ctx.save(); ctx.translate(x, SY(s.flying.y) - Math.sin(k * Math.PI) * 24); ctx.rotate(k * Math.PI * 4); axe(ctx, 1); ctx.restore()
    }
    // Grimpeur.
    const jump = s.climbAt >= 0 ? Math.sin(clamp((s.t - s.climbAt) / 0.45, 0, 1) * Math.PI) : 0
    const reachUp = s.failAt >= 0 ? Math.sin(clamp((s.t - s.failAt) / 0.6, 0, 1) * Math.PI) : 0
    drawClimber(ctx, CLIMB_X + jump * 30, SY(shown) + HAND, faces.climber, s.t, reachUp, s.mode === 'end' && s.climb - START >= PIOLETS_WIN)
    for (const p of s.sparks) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = '#E8F6FF'; ctx.beginPath(); ctx.arc(p.x + p.vx * 20, SY(p.y), 5, 0, 7); ctx.fill() }
    ctx.globalAlpha = 0.75; ctx.fillStyle = '#fff'
    for (const f of s.flakes) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill() }
    ctx.globalAlpha = 1

    // Tableau de bord : hauteur, piolets restants, temps.
    ctx.fillStyle = 'rgba(19,8,53,.62)'; ctx.beginPath(); ctx.roundRect(18, 18, W - 36, 128, 18); ctx.fill()
    ctx.fillStyle = '#fff'; ctx.font = `800 46px ${FONT}`; ctx.fillText(`${(s.climb - START).toFixed(1)} m`, 38, 76)
    ctx.font = `600 22px ${FONT}`; ctx.fillStyle = '#C9BBF5'; ctx.fillText(`objectif ${PIOLETS_WIN} m`, 40, 108)
    for (let i = 0; i < PICKS; i++) {
      ctx.save(); ctx.translate(W - 50 - (i % 6) * 40, 48 + Math.floor(i / 6) * 44); ctx.scale(0.55, 0.55); ctx.rotate(-0.5)
      ctx.globalAlpha = i < s.left ? 1 : 0.2; axe(ctx, 1); ctx.restore()
    }
    const tk = s.time / TIME_LIMIT
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.roundRect(38, 122, W - 76, 10, 5); ctx.fill()
    ctx.fillStyle = tk > 0.25 ? '#04F06A' : '#FF6B8A'; ctx.beginPath(); ctx.roundRect(38, 122, (W - 76) * tk, 10, 5); ctx.fill()
    if (s.msg) {
      ctx.font = `800 34px ${FONT}`; ctx.textAlign = 'center'
      const w = ctx.measureText(s.msg.t).width + 44
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 168, w, 60, 16); ctx.fill()
      ctx.fillStyle = s.msg.good ? '#027835' : '#D62839'; ctx.fillText(s.msg.t, W / 2, 210); ctx.textAlign = 'left'
    }
    if (s.mode === 'end' && s.t - s.endAt > 0.3) {
      const won = s.climb - START >= PIOLETS_WIN
      panel(ctx, W, H, won ? 'Sommet conquis !' : 'Ascension terminée', [`Hauteur atteinte : ${(s.climb - START).toFixed(1)} m`, s.time === 0 && s.left > 0 ? `Temps écoulé (${s.left} piolet${s.left > 1 ? 's' : ''} non lancé${s.left > 1 ? 's' : ''})` : `${s.picks.filter((p) => p.ok).length} piolets sur ${PICKS} utiles`])
    }
  }

  useLoop((dt) => { update(dt); draw() })

  return (
    <div className="game">
      <div className="cgame__stage">
        <canvas ref={cv} width={W} height={H} onPointerDown={(e) => { e.preventDefault(); throwPick(e.timeStamp) }} />
        {mode === 'intro' && (
          <div className="stage__overlay">
            <p className="strong" style={{ color: '#fff', margin: 0 }}>{character ? character.name : 'Le lanceur'} au trampoline{climber ? `, ${climber.name} à l'escalade` : ''}</p>
            <p className="stage__keys">Touchez l'écran (ou Espace) pour lancer un piolet dans le mur, à la hauteur où vous êtes. Il doit arriver dans la zone verte : trop haut, le grimpeur ne l'atteint pas ; trop bas, il ne sert à rien. {PICKS} piolets, {TIME_LIMIT} s. Objectif {PIOLETS_WIN} m.</p>
            <button className="btn btn--grad" onClick={start}>Commencer</button>
          </div>
        )}
      </div>
      <div className="cgame__pad">
        <button className="cgame__btn is-main" disabled={mode !== 'play' || busy} onPointerDown={(e) => { e.preventDefault(); throwPick(e.timeStamp) }}>
          {mode === 'end' ? 'Terminé' : 'Lancer le piolet !'}
        </button>
      </div>
    </div>
  )
}

function tree(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number) {
  ctx.fillStyle = '#1C0B50'; ctx.beginPath(); ctx.moveTo(x, y - 120 * s); ctx.lineTo(x + 44 * s, y); ctx.lineTo(x - 44 * s, y); ctx.fill()
  const cols = ['#04F06A', '#F49AC1', '#FFD166', '#4682B4']
  for (let k = 0; k < 7; k++) { ctx.fillStyle = cols[(k + Math.floor(t * 2)) % 4]; ctx.beginPath(); ctx.arc(x + Math.sin(k * 2.1) * (6 + k * 4) * s, y - (104 - k * 14) * s, 4 * s, 0, 7); ctx.fill() }
  ctx.fillStyle = '#FFD166'; star(ctx, x, y - 122 * s, 10 * s)
}

/** Mur de glace, avec fissures et stalactites fixées au mur (elles défilent avec la montée). */
function drawWall(ctx: CanvasRenderingContext2D, SY: (m: number) => number, camY: number, t: number) {
  const g = ctx.createLinearGradient(WALL_X, 0, W, 0)
  g.addColorStop(0, '#BFE6FF'); g.addColorStop(0.25, '#8CCBF2'); g.addColorStop(1, '#5A9FD6')
  ctx.fillStyle = g; ctx.fillRect(WALL_X, 0, W - WALL_X, H)
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(WALL_X, 0, 6, H)
  const from = Math.floor(camY - 6), to = Math.ceil(camY + 9)
  for (let m = from; m <= to; m++) {
    const y = SY(m), r = (Math.sin(m * 12.9898) * 43758.5453) % 1
    const rr = Math.abs(r)
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(WALL_X + 30 + rr * 120, y); ctx.lineTo(WALL_X + 70 + rr * 120, y + 18); ctx.lineTo(WALL_X + 60 + rr * 140, y + 40); ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.ellipse(WALL_X + 140 + rr * 90, y + 30, 26, 10, 0.4, 0, 7); ctx.fill()
    if ((m - START) % 5 === 0 && m > START) {
      ctx.fillStyle = 'rgba(19,8,53,.55)'; ctx.beginPath(); ctx.roundRect(W - 92, y - 18, 78, 36, 10); ctx.fill()
      ctx.fillStyle = '#fff'; ctx.font = `800 22px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${m - START} m`, W - 53, y + 8); ctx.textAlign = 'left'
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(W - 100, y - 1, 8, 2)
    }
    // Stalactites sur le bord du mur.
    if (m % 3 === 0) {
      ctx.fillStyle = 'rgba(232,246,255,.9)'
      const wob = Math.sin(t * 1.5 + m) * 1.5
      ctx.beginPath(); ctx.moveTo(WALL_X - 2, y); ctx.lineTo(WALL_X + 14, y); ctx.lineTo(WALL_X + 4 + wob, y + 46); ctx.fill()
    }
  }
}

/** Piolet (dessiné centré, tête vers la droite). */
function axe(ctx: CanvasRenderingContext2D, s: number) {
  ctx.fillStyle = '#D62839'; ctx.beginPath(); ctx.roundRect(-34 * s, -5 * s, 48 * s, 10 * s, 4 * s); ctx.fill()
  ctx.fillStyle = '#fff'; for (let k = 0; k < 3; k++) ctx.fillRect((-28 + k * 14) * s, -5 * s, 5 * s, 10 * s)
  ctx.fillStyle = '#D9DEE8'; ctx.beginPath()
  ctx.moveTo(12 * s, -20 * s); ctx.lineTo(22 * s, -18 * s); ctx.lineTo(20 * s, 0); ctx.lineTo(34 * s, 20 * s); ctx.lineTo(18 * s, 8 * s); ctx.lineTo(12 * s, 6 * s); ctx.closePath(); ctx.fill()
  ctx.strokeStyle = '#8A93A6'; ctx.lineWidth = 2 * s; ctx.stroke()
}

function drawPick(ctx: CanvasRenderingContext2D, x: number, y: number, ok: boolean, k: number) {
  ctx.save(); ctx.translate(x - 8 + (1 - k) * -30, y); ctx.rotate(-0.15)
  if (!ok) ctx.globalAlpha = 0.45
  axe(ctx, 1.1)
  ctx.restore()
  if (!ok) { ctx.strokeStyle = 'rgba(214,40,57,.8)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 30, y - 14); ctx.lineTo(x - 6, y + 10); ctx.moveTo(x - 6, y - 14); ctx.lineTo(x - 30, y + 10); ctx.stroke() }
}

function trampoline(ctx: CanvasRenderingContext2D, x: number, y: number, squash: number) {
  ctx.fillStyle = '#5A3A1A'; ctx.fillRect(x - 84, y, 168, 16)
  ctx.strokeStyle = '#130835'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x - 78, y); ctx.quadraticCurveTo(x, y + squash * 2, x + 78, y); ctx.stroke()
  ctx.strokeStyle = '#D62839'; ctx.lineWidth = 10; ctx.setLineDash([16, 12])
  ctx.beginPath(); ctx.moveTo(x - 86, y + 2); ctx.lineTo(x + 86, y + 2); ctx.stroke(); ctx.setLineDash([])
}

function drawThrower(ctx: CanvasRenderingContext2D, x: number, y: number, face: HTMLCanvasElement, throwK: number, holding: boolean) {
  // Pieds à y ; parka, bras lanceur qui fouette vers le mur.
  ctx.fillStyle = '#130835'; ctx.fillRect(x - 18, y - 30, 14, 30); ctx.fillRect(x + 4, y - 30, 14, 30)
  ctx.fillStyle = '#6D4AFF'; ctx.beginPath(); ctx.roundRect(x - 30, y - 96, 60, 70, [24, 24, 12, 12]); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.fillRect(x - 30, y - 44, 60, 8)
  const a = -2.4 + throwK * 2.6
  ctx.save(); ctx.translate(x + 20, y - 82); ctx.rotate(a)
  ctx.fillStyle = '#6D4AFF'; ctx.beginPath(); ctx.roundRect(-8, -6, 46, 16, 8); ctx.fill()
  if (holding && throwK >= 1) { ctx.translate(50, 2); ctx.rotate(0.6); axe(ctx, 0.8) }
  ctx.restore()
  const hs = 80
  ctx.drawImage(face, x - hs / 2, y - 96 - hs + 14, hs, hs)
  ctx.fillStyle = '#04C46A'; ctx.beginPath(); ctx.moveTo(x - 34, y - 160); ctx.quadraticCurveTo(x, y - 210, x + 34, y - 160); ctx.closePath(); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(x - 36, y - 166, 72, 12, 6); ctx.fill(); ctx.beginPath(); ctx.arc(x, y - 192, 9, 0, 7); ctx.fill()
}

function drawClimber(ctx: CanvasRenderingContext2D, x: number, y: number, face: HTMLCanvasElement, t: number, reachUp: number, cheer: boolean) {
  // Pieds à y, contre le mur ; une main sur le piolet au-dessus de la tête.
  const sway = Math.sin(t * 2) * 2
  ctx.fillStyle = '#130835'; ctx.fillRect(x - 16 + sway, y - 30, 12, 30); ctx.fillRect(x + 4 + sway, y - 30, 12, 30)
  ctx.fillStyle = '#D23C78'; ctx.beginPath(); ctx.roundRect(x - 26 + sway, y - 92, 52, 66, [22, 22, 10, 10]); ctx.fill()
  ctx.fillStyle = '#FFD166'; ctx.fillRect(x - 26 + sway, y - 46, 52, 7)
  ctx.strokeStyle = '#D23C78'; ctx.lineWidth = 13; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(x - 14 + sway, y - 82); ctx.lineTo(x - 36, y - HAND - reachUp * 50 + (cheer ? 0 : 0)); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(x + 14 + sway, y - 82); ctx.lineTo(x + (cheer ? 36 : 22), y - 82 - (cheer ? 80 : 30)); ctx.stroke()
  const hs = 74
  ctx.drawImage(face, x - hs / 2 + sway, y - 92 - hs + 12, hs, hs)
  ctx.fillStyle = '#FFD166'; ctx.beginPath(); ctx.moveTo(x - 32 + sway, y - 150); ctx.quadraticCurveTo(x + sway, y - 196, x + 32 + sway, y - 150); ctx.closePath(); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(x - 34 + sway, y - 156, 68, 11, 5); ctx.fill()
}
