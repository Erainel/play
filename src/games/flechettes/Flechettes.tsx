// Fléchettes : on lance d'un glissement du doigt vers la cible.
import { useRef, useState } from 'react'
import type { GameProps } from '../types'
import { canvasPoint, panel, useLoop } from '../canvas'
import { NUMBERS, RINGS, scoreAt, type Hit } from './board'
import { DARTS_PER_ROUND, DARTS_ROUNDS, DARTS_WIN } from './def'
import '../common.css'

const W = 720, H = 1040, CX = 360, CY = 370, R = 280 // R : rayon du double extérieur, en pixels
const MM = R / RINGS.doubleOut
const ORIGIN = { x: CX, y: 930 }
const GAIN_X = 1.0, GAIN_Y = 1.7 // un geste de 330 px vers le haut vise le centre
const SCATTER = 12 // dispersion propre au lancer, en pixels
const FONT = '"Plus Jakarta Sans", system-ui, sans-serif'
const gauss = () => Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(2 * Math.PI * Math.random())

interface Dart { x: number; y: number; hit: Hit; t: number }
type Mode = 'ready' | 'flying' | 'pause' | 'end'

export default function Flechettes({ onFinish }: GameProps) {
  const cv = useRef<HTMLCanvasElement>(null)
  const finishRef = useRef(onFinish)
  finishRef.current = onFinish
  const st = useRef({
    mode: 'ready' as Mode, round: 1, darts: [] as Dart[], total: 0, roundTotal: 0, pauseT: 0, t: 0,
    drag: null as null | { x0: number; y0: number; x: number; y: number },
    flight: null as null | { x: number; y: number; t: number },
    last: null as null | { hit: Hit; t: number },
  })
  const [mode, setModeState] = useState<Mode>('ready')
  const setMode = (m: Mode) => { st.current.mode = m; setModeState(m) }

  function update(dt: number) {
    const s = st.current
    s.t += dt
    if (s.last && (s.last.t -= dt) <= 0) s.last = null
    if (s.mode === 'flying' && s.flight) {
      s.flight.t += dt / 0.32
      if (s.flight.t >= 1) {
        const hit = scoreAt((s.flight.x - CX) / MM, (CY - s.flight.y) / MM)
        s.darts.push({ x: s.flight.x, y: s.flight.y, hit, t: 0 })
        s.total += hit.points
        s.roundTotal += hit.points
        s.last = { hit, t: 1.2 }
        s.flight = null
        if (s.darts.length < DARTS_PER_ROUND) setMode('ready')
        else { s.pauseT = 1.4; setMode('pause') }
      }
    }
    if (s.mode === 'pause' && (s.pauseT -= dt) <= 0) {
      if (s.round >= DARTS_ROUNDS) {
        setMode('end')
        window.setTimeout(() => finishRef.current({ value: s.total, won: s.total >= DARTS_WIN }), 2200)
      } else { s.round++; s.darts = []; s.roundTotal = 0; setMode('ready') }
    }
  }

  function draw() {
    const ctx = cv.current?.getContext('2d')
    if (!ctx) return
    const s = st.current
    // Mur et cible.
    const bg = ctx.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, '#1B1240'); bg.addColorStop(1, '#2E1B66')
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(CX + 6, CY + 10, R + 52, 0, 7); ctx.fill()
    ctx.fillStyle = '#121212'; ctx.beginPath(); ctx.arc(CX, CY, R + 48, 0, 7); ctx.fill()
    const seg = (r0: number, r1: number, colors: [string, string]) => {
      for (let i = 0; i < 20; i++) {
        const a0 = ((i * 18 - 9 - 90) * Math.PI) / 180, a1 = a0 + (18 * Math.PI) / 180
        ctx.fillStyle = colors[i % 2]
        ctx.beginPath(); ctx.arc(CX, CY, r1 * MM, a0, a1); ctx.arc(CX, CY, r0 * MM, a1, a0, true); ctx.closePath(); ctx.fill()
      }
    }
    seg(RINGS.tripleOut, RINGS.doubleIn, ['#1A1A1A', '#F3E7C9'])
    seg(RINGS.outerBull, RINGS.tripleIn, ['#1A1A1A', '#F3E7C9'])
    seg(RINGS.doubleIn, RINGS.doubleOut, ['#D62839', '#1E8C4E'])
    seg(RINGS.tripleIn, RINGS.tripleOut, ['#D62839', '#1E8C4E'])
    ctx.fillStyle = '#1E8C4E'; ctx.beginPath(); ctx.arc(CX, CY, RINGS.outerBull * MM, 0, 7); ctx.fill()
    ctx.fillStyle = '#D62839'; ctx.beginPath(); ctx.arc(CX, CY, RINGS.bull * MM, 0, 7); ctx.fill()
    ctx.strokeStyle = 'rgba(200,200,200,.55)'; ctx.lineWidth = 1.5
    for (const r of [RINGS.outerBull, RINGS.tripleIn, RINGS.tripleOut, RINGS.doubleIn, RINGS.doubleOut]) { ctx.beginPath(); ctx.arc(CX, CY, r * MM, 0, 7); ctx.stroke() }
    ctx.fillStyle = '#fff'; ctx.font = `800 30px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    NUMBERS.forEach((n, i) => { const a = ((i * 18 - 90) * Math.PI) / 180; ctx.fillText(String(n), CX + Math.cos(a) * (R + 26), CY + Math.sin(a) * (R + 26)) })
    ctx.textBaseline = 'alphabetic'
    // Fléchettes plantées.
    for (const d of s.darts) drawDart(ctx, d.x, d.y, 0.5, true)
    // Fléchette en vol ou prête.
    if (s.flight) {
      const k = s.flight.t, x = ORIGIN.x + (s.flight.x - ORIGIN.x) * k, y = ORIGIN.y + (s.flight.y - ORIGIN.y) * k - Math.sin(k * Math.PI) * 40
      drawDart(ctx, x, y, 1 - 0.5 * k, false)
    } else if (s.mode === 'ready') {
      const d = s.drag
      if (d) {
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 10; ctx.lineCap = 'round'
        ctx.beginPath(); ctx.moveTo(d.x0, d.y0); ctx.lineTo(d.x, d.y); ctx.stroke()
      }
      drawDart(ctx, ORIGIN.x, ORIGIN.y + (d ? 12 : Math.sin(s.t * 3) * 4), 1, false)
    }
    // Tableau de bord.
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = `800 34px ${FONT}`
    ctx.fillText(`${s.total} pts`, 28, 52)
    ctx.textAlign = 'right'; ctx.font = `700 26px ${FONT}`; ctx.fillStyle = '#C9BBF5'
    ctx.fillText(`Volée ${s.round}/${DARTS_ROUNDS}`, W - 28, 50)
    for (let i = 0; i < DARTS_PER_ROUND; i++) {
      ctx.fillStyle = i < DARTS_PER_ROUND - s.darts.length - (s.flight ? 1 : 0) ? '#FFD166' : 'rgba(255,255,255,.2)'
      ctx.beginPath(); ctx.roundRect(W - 40 - i * 26, 66, 14, 34, 6); ctx.fill()
    }
    ctx.textAlign = 'left'; ctx.font = `600 24px ${FONT}`; ctx.fillStyle = '#C9BBF5'
    ctx.fillText(`objectif ${DARTS_WIN}`, 28, 86)
    if (s.last) {
      const { hit } = s.last
      ctx.globalAlpha = Math.min(1, s.last.t * 2); ctx.textAlign = 'center'
      ctx.font = `800 64px ${FONT}`; ctx.fillStyle = hit.points >= 50 || hit.label.startsWith('T') ? '#FFD166' : '#fff'
      ctx.fillText(hit.points ? `${hit.label} · ${hit.points}` : 'Raté !', CX, 770)
      ctx.globalAlpha = 1
    }
    if (s.mode === 'pause') {
      ctx.textAlign = 'center'; ctx.font = `700 34px ${FONT}`; ctx.fillStyle = '#fff'
      ctx.fillText(`Volée ${s.round} : ${s.roundTotal} points`, CX, 840)
    }
    if (s.mode === 'ready' && !s.drag && s.darts.length === 0 && s.round === 1) {
      ctx.textAlign = 'center'; ctx.font = `700 28px ${FONT}`; ctx.fillStyle = 'rgba(255,255,255,.8)'
      ctx.fillText('Glissez vers le haut pour lancer', CX, 1010)
    }
    ctx.textAlign = 'left'
    if (s.mode === 'end') panel(ctx, W, H, s.total >= DARTS_WIN ? 'Bien visé !' : 'Partie terminée', [`${s.total} points en ${DARTS_ROUNDS * DARTS_PER_ROUND} fléchettes`])
  }

  useLoop((dt) => { update(dt); draw() })

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = st.current
    if (s.mode !== 'ready' || !cv.current) return
    const p = canvasPoint(cv.current, e)
    if (p.y < H * 0.55) return
    cv.current.setPointerCapture(e.pointerId)
    s.drag = { x0: p.x, y0: p.y, x: p.x, y: p.y }
  }
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = st.current
    if (!s.drag || !cv.current) return
    const p = canvasPoint(cv.current, e)
    s.drag.x = p.x; s.drag.y = p.y
  }
  const up = () => {
    const s = st.current, d = s.drag
    s.drag = null
    if (!d || s.mode !== 'ready') return
    const dx = d.x - d.x0, dy = d.y - d.y0
    if (dy > -40) return // geste trop court ou vers le bas : on ne lance pas
    s.flight = { x: ORIGIN.x + dx * GAIN_X + gauss() * SCATTER, y: ORIGIN.y + dy * GAIN_Y + gauss() * SCATTER, t: 0 }
    setMode('flying')
  }

  return (
    <div className="game">
      <div className="cgame__stage">
        <canvas ref={cv} width={W} height={H} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => (st.current.drag = null)} aria-label="Cible de fléchettes" />
      </div>
      <p className="muted cgame__help">{mode === 'end' ? 'Partie terminée' : 'Partez du bas de l’écran et glissez vers la cible : plus le geste est long, plus la fléchette monte.'}</p>
    </div>
  )
}

/** Fléchette vue de dos, pointe vers le haut ; stuck = plantée dans la cible. */
function drawDart(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, stuck: boolean) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k)
  if (stuck) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(6, 30, 8, 28, 0.2, 0, 7); ctx.fill() }
  ctx.fillStyle = '#C0C6D0'; ctx.fillRect(-2, -8, 4, 14)
  ctx.fillStyle = '#6D4AFF'; ctx.beginPath(); ctx.roundRect(-6, 4, 12, 40, 5); ctx.fill()
  ctx.fillStyle = '#FFD166'; ctx.fillRect(-6, 18, 12, 4)
  ctx.fillStyle = '#D23C78'
  ctx.beginPath(); ctx.moveTo(0, 44); ctx.lineTo(-20, 76); ctx.lineTo(0, 68); ctx.lineTo(20, 76); ctx.closePath(); ctx.fill()
  ctx.restore()
}
