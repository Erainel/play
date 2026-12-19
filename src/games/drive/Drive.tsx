// Le Drive du Père Noël, repris du calendrier de l'avent : la tête du personnage choisi remplace la photo.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { GameProps } from '../types'
import { clamp, faceSprite, panel, useLoop } from '../canvas'
import { angleAt, launch, makeCourse, nextStart, powerAt, step, type Ball, type Obstacle } from './physics'
import { DRIVE_SHOTS, DRIVE_WIN } from './def'
import '../common.css'

const W = 900, H = 900, GY = 740, S = 20
const FONT = '"Plus Jakarta Sans", system-ui, sans-serif'
const GIFT = ['#6D4AFF', '#04C46A', '#4682B4', '#D23C78']
const MSG = {
  gift: ['Bloqué par un cadeau !', 'Livraison anticipée…', 'Le cadeau a tout arrêté !'],
  tree: ['Coincé dans un sapin !', 'Une boule de plus au sapin…', 'Le sapin la garde !'],
  wreath: ['Rebond sur la couronne !', 'Boing ! Couronne magique !'],
}
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
type Mode = 'intro' | 'aim' | 'power' | 'swing' | 'fly' | 'landed' | 'end'

export default function Drive({ seed, character, onFinish }: GameProps) {
  const course = useMemo(() => makeCourse(seed), [seed])
  const face = useMemo(() => faceSprite(character), [character])
  const cv = useRef<HTMLCanvasElement>(null)
  const finishRef = useRef(onFinish)
  finishRef.current = onFinish
  const st = useRef({
    mode: 'intro' as Mode, shot: 1, shots: [] as number[], startX: 0, angT: 0, powT: 0, pow: 0, swing: 0, t: 0, camX: -W * 0.3, zoom: 1,
    ball: { x: 1.4, y: 0.45, vx: 0, vy: 0, spin: 0 } as Ball, msg: null as null | { t: string; k: number },
    flakes: Array.from({ length: 60 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2.4 + 0.8, s: Math.random() * 25 + 15 })),
  })
  const [mode, setModeState] = useState<Mode>('intro')
  const setMode = (m: Mode) => { st.current.mode = m; setModeState(m) }

  const resetShot = () => {
    const s = st.current
    s.angT = 0; s.powT = 0; s.swing = 0
    s.ball = { x: s.startX + 1.4, y: 0.45, vx: 0, vy: 0, spin: 0 }
    setMode('aim')
  }

  const act = () => {
    const s = st.current
    if (s.mode === 'aim') setMode('power')
    else if (s.mode === 'power') { s.swing = 0; setMode('swing') }
    else if (s.mode === 'landed') {
      s.shots.push(Math.max(0, s.ball.x - s.startX))
      if (s.shot >= DRIVE_SHOTS) {
        setMode('end')
        const total = Math.round(Math.max(0, s.ball.x) * 10) / 10
        window.setTimeout(() => finishRef.current({ value: total, won: total >= DRIVE_WIN }), 2400)
        return
      }
      s.shot++
      s.startX = nextStart(course, s.ball.x)
      s.msg = null
      resetShot()
    }
  }
  const actRef = useRef(act)
  actRef.current = act

  useEffect(() => {
    const down = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) actRef.current() } }
    addEventListener('keydown', down)
    return () => removeEventListener('keydown', down)
  }, [])

  function update(dt: number) {
    const s = st.current
    s.t += dt
    for (const f of s.flakes) { f.y += f.s * dt; f.x += Math.sin(s.t + f.r * 3) * 6 * dt; if (f.y > H) { f.y = -4; f.x = Math.random() * W } }
    if (s.mode === 'aim') s.angT += dt
    if (s.mode === 'power') { s.powT += dt; s.pow = powerAt(s.powT) }
    if (s.mode === 'swing') { s.swing += dt * 4.5; if (s.swing >= 0.62) { launch(s.ball, angleAt(s.angT), s.pow); setMode('fly') } }
    if (s.mode === 'fly') {
      const steps = 4, h = (dt * 1.35) / steps
      for (let i = 0; i < steps && s.mode === 'fly'; i++) {
        const r = step(s.ball, course, h)
        if (r.hit) s.msg = { t: pick(MSG[r.hit]), k: r.hit === 'wreath' ? 1.4 : 1.8 }
        if (r.stopped) setMode('landed')
      }
    }
    for (const o of course) if (o.t === 'wreath' && o.hitT) o.hitT = Math.max(0, o.hitT - dt)
    if (s.msg && (s.msg.k -= dt) <= 0) s.msg = null
    const tx = s.ball.x * S - W * 0.3
    s.camX += (tx - s.camX) * Math.min(1, dt * (s.mode === 'fly' ? 8 : 4))
    const tz = clamp((GY - 160) / (s.ball.y * S + 180), 0.45, 1)
    s.zoom += (tz - s.zoom) * Math.min(1, dt * 4)
  }

  function draw() {
    const ctx = cv.current?.getContext('2d')
    if (!ctx) return
    const s = st.current
    const WX = (m: number) => m * S - s.camX, WY = (m: number) => GY - m * S
    // Ciel, étoiles, aurore.
    const g = ctx.createLinearGradient(0, 0, 0, GY)
    g.addColorStop(0, '#130835'); g.addColorStop(0.6, '#250F6B'); g.addColorStop(1, '#451DC7')
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#fff'
    for (let i = 0; i < 50; i++) { const x = (i * 211 - s.camX * 0.03) % W, y = (i * 97) % 360; ctx.globalAlpha = 0.4 + 0.4 * Math.sin(s.t * 2 + i); ctx.fillRect((x + W) % W, y, 3, 3) }
    ctx.globalAlpha = 1
    for (let k = 0; k < 3; k++) {
      const base = 150 + k * 44
      ctx.beginPath(); ctx.moveTo(0, base)
      for (let x = 0; x <= W; x += 40) ctx.lineTo(x, base + Math.sin(x / 170 + s.t * 0.5 + k) * 26 + Math.sin(x / 53 + k) * 6)
      ctx.lineTo(W, base + 100); ctx.lineTo(0, base + 100); ctx.closePath()
      const a = ctx.createLinearGradient(0, base - 30, 0, base + 100)
      const col = k === 1 ? '210,60,170' : '4,240,150'
      a.addColorStop(0, `rgba(${col},0)`); a.addColorStop(0.4, `rgba(${col},.2)`); a.addColorStop(1, `rgba(${col},0)`)
      ctx.fillStyle = a; ctx.fill()
    }
    // Montagnes et décor en parallaxe.
    layer(s.camX, 0.08, 230, (x, i) => {
      const y = GY - 60, h = 170 + ((i * 53) % 100)
      ctx.fillStyle = '#896BE9'; ctx.globalAlpha = 0.55
      ctx.beginPath(); ctx.moveTo(x - 170, y); ctx.lineTo(x, y - h); ctx.lineTo(x + 170, y); ctx.fill()
      ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.7
      ctx.beginPath(); ctx.moveTo(x - 40, y - h + 38); ctx.lineTo(x, y - h); ctx.lineTo(x + 40, y - h + 38); ctx.lineTo(x + 14, y - h + 28); ctx.lineTo(x, y - h + 42); ctx.lineTo(x - 16, y - h + 30); ctx.fill()
      ctx.globalAlpha = 1
    })
    ctx.fillStyle = '#E9E4FB'; ctx.beginPath(); ctx.moveTo(0, GY - 40)
    for (let x = 0; x <= W; x += 60) ctx.lineTo(x, GY - 40 + Math.sin((x + s.camX * 0.25) / 140) * 10)
    ctx.lineTo(W, GY); ctx.lineTo(0, GY); ctx.fill()
    layer(s.camX, 0.25, 340, (x, i) => {
      const y = GY - 36
      if (i % 3 === 0) igloo(ctx, x, y)
      else if (i % 3 === 1) { reindeer(ctx, x - 30, y, 1, '#250F6B'); reindeer(ctx, x + 40, y + 2, 0.8, '#331595') }
      else { ctx.fillStyle = '#331595'; ctx.beginPath(); ctx.moveTo(x, y - 80); ctx.lineTo(x + 30, y); ctx.lineTo(x - 30, y); ctx.fill() }
    })

    // Monde, avec zoom arrière quand la boule monte.
    ctx.save()
    const z = s.zoom
    ctx.translate(W * 0.3 * (1 - z), GY * (1 - z)); ctx.scale(z, z)
    const sg = ctx.createLinearGradient(0, GY, 0, H)
    sg.addColorStop(0, '#FFFFFF'); sg.addColorStop(1, '#E9E4FB')
    ctx.fillStyle = sg; ctx.fillRect(-W, GY, W * 6, H * 3)
    ctx.font = `700 30px ${FONT}`; ctx.textAlign = 'center'
    const from = Math.floor(s.camX / S / 50) * 50 - 100, to = from + W / z / S + 150
    for (let m = Math.max(0, from); m < to; m += 50) { const x = WX(m); ctx.fillStyle = '#C9BBF5'; ctx.fillRect(x - 2, GY, 4, 22); ctx.fillStyle = '#250F6B'; ctx.fillText(`${m} m`, x, GY + 58) }
    ctx.textAlign = 'left'
    for (const o of course) { const x = WX(o.x); if (x > -200 && x < W / z + 200) drawObstacle(ctx, o, x) }
    drawSanta(ctx, WX(s.startX), face, s.mode, s.swing)
    drawBauble(ctx, WX(s.ball.x), WY(s.ball.y), s.ball, z)
    if (s.mode === 'aim' || s.mode === 'power') {
      const x = WX(s.startX) + 28, y = GY - 14, a = (angleAt(s.angT) * Math.PI) / 180, L = 170
      ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 3; ctx.setLineDash([5, 7])
      ctx.beginPath(); ctx.arc(x, y, L, -Math.PI / 2, 0); ctx.stroke(); ctx.setLineDash([])
      ctx.strokeStyle = s.mode === 'aim' ? '#04F06A' : '#fff'; ctx.lineWidth = 8; ctx.lineCap = 'round'
      const ex = x + Math.cos(a) * L, ey = y - Math.sin(a) * L
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke()
      ctx.fillStyle = ctx.strokeStyle
      ctx.beginPath(); ctx.moveTo(ex + Math.cos(a) * 18, ey - Math.sin(a) * 18); ctx.lineTo(ex + Math.cos(a + 2.4) * 18, ey - Math.sin(a + 2.4) * 18); ctx.lineTo(ex + Math.cos(a - 2.4) * 18, ey - Math.sin(a - 2.4) * 18); ctx.fill()
      ctx.font = `800 30px ${FONT}`; ctx.fillStyle = '#fff'; ctx.fillText(`${Math.round(angleAt(s.angT))}°`, ex + 18, ey - 12)
    }
    ctx.restore()

    ctx.globalAlpha = 0.75; ctx.fillStyle = '#fff'
    for (const f of s.flakes) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill() }
    ctx.globalAlpha = 1
    // Flèche quand la boule sort par le haut.
    const sy = GY * (1 - z) + z * WY(s.ball.y)
    if (s.mode === 'fly' && sy < 40) {
      const sx = W * 0.3 * (1 - z) + z * WX(s.ball.x)
      ctx.fillStyle = '#04F06A'; ctx.beginPath(); ctx.moveTo(sx, 160); ctx.lineTo(sx - 18, 190); ctx.lineTo(sx + 18, 190); ctx.fill()
      ctx.font = `700 28px ${FONT}`; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(`${s.ball.y.toFixed(0)} m`, sx, 222); ctx.textAlign = 'left'
    }
    // Tableau de bord.
    ctx.fillStyle = 'rgba(19,8,53,.6)'; ctx.beginPath(); ctx.roundRect(20, 20, 470, 124, 18); ctx.fill()
    ctx.fillStyle = '#fff'; ctx.font = `700 30px ${FONT}`; ctx.fillText(`Coup ${Math.min(s.shot, DRIVE_SHOTS)} / ${DRIVE_SHOTS}`, 40, 62)
    for (let i = 0; i < DRIVE_SHOTS; i++) { ctx.fillStyle = i < s.shots.length ? '#04F06A' : i === s.shots.length ? '#fff' : 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(268 + i * 40, 52, 12, 0, 7); ctx.fill() }
    ctx.fillStyle = '#fff'; ctx.font = `800 44px ${FONT}`; ctx.fillText(`${Math.max(0, s.ball.x).toFixed(1)} m`, 40, 122)
    ctx.font = `600 24px ${FONT}`; ctx.fillStyle = '#C9BBF5'; ctx.fillText(`objectif ${DRIVE_WIN} m`, 280, 120)
    if (s.mode === 'aim' || s.mode === 'power') {
      const bx = W - 84, by = 210, bh = 380
      ctx.fillStyle = 'rgba(19,8,53,.6)'; ctx.beginPath(); ctx.roundRect(bx - 14, by - 50, 72, bh + 70, 16); ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(bx, by, 44, bh)
      const pg = ctx.createLinearGradient(0, by + bh, 0, by)
      pg.addColorStop(0, '#4682B4'); pg.addColorStop(0.6, '#896BE9'); pg.addColorStop(1, '#04F06A')
      const p = s.mode === 'power' ? s.pow : 0
      ctx.fillStyle = pg; ctx.fillRect(bx, by + bh * (1 - p), 44, bh * p)
      ctx.fillStyle = '#fff'; ctx.font = `800 26px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('⚡', bx + 22, by - 14)
      const stepTxt = s.mode === 'aim' ? "1. Bloquez l'angle" : '2. Bloquez la puissance'
      ctx.font = `800 34px ${FONT}`
      const w = ctx.measureText(stepTxt).width + 44
      ctx.fillStyle = 'rgba(19,8,53,.6)'; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2 - 40, 170, w, 62, 16); ctx.fill()
      ctx.fillStyle = '#04F06A'; ctx.fillText(stepTxt, W / 2 - 40, 214); ctx.textAlign = 'left'
    }
    if (s.msg) {
      ctx.font = `800 36px ${FONT}`; ctx.textAlign = 'center'
      const w = ctx.measureText(s.msg.t).width + 48
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 250, w, 66, 18); ctx.fill()
      ctx.fillStyle = '#250F6B'; ctx.fillText(s.msg.t, W / 2, 296); ctx.textAlign = 'left'
    }
    if (s.mode === 'landed') {
      const d = Math.max(0, s.ball.x - s.startX)
      panelSmall(ctx, `Coup ${s.shot} : ${d.toFixed(1)} m`, s.shot < DRIVE_SHOTS ? 'Touchez pour le coup suivant' : 'Touchez pour le score final')
    }
    if (s.mode === 'end') {
      const total = Math.max(0, s.ball.x)
      panel(ctx, W, H, total >= DRIVE_WIN ? 'Objectif atteint !' : 'Partie terminée', [`Distance totale : ${total.toFixed(1)} m`, s.shots.map((d) => `${d.toFixed(0)} m`).join(' · ')])
    }
  }

  useLoop((dt) => { update(dt); draw() })

  const label = mode === 'aim' ? "Bloquer l'angle" : mode === 'power' ? 'Bloquer la puissance' : mode === 'landed' ? 'Coup suivant' : mode === 'end' ? 'Terminé' : 'En vol…'
  return (
    <div className="game">
      <div className="cgame__stage">
        <canvas ref={cv} width={W} height={H} onPointerDown={(e) => { e.preventDefault(); act() }} />
        {mode === 'intro' && (
          <div className="stage__overlay">
            <p className="strong" style={{ color: '#fff', margin: 0 }}>{character ? character.name : 'Le Père Noël'} au départ</p>
            <p className="stage__keys">Touchez l'écran (ou Espace) pour bloquer l'angle, puis la puissance. {DRIVE_SHOTS} coups, objectif {DRIVE_WIN} m.</p>
            <button className="btn btn--grad" onClick={resetShot}>Commencer</button>
          </div>
        )}
      </div>
      <div className="cgame__pad">
        <button className="cgame__btn is-main" disabled={mode !== 'aim' && mode !== 'power' && mode !== 'landed'} onPointerDown={(e) => { e.preventDefault(); act() }}>
          {label}
        </button>
      </div>
    </div>
  )
}

function layer(camX: number, par: number, spacing: number, fn: (x: number, i: number) => void) {
  const off = -(camX * par) % spacing
  for (let x = off - spacing; x < W + spacing; x += spacing) fn(x, Math.floor((x - off + camX * par) / spacing))
}

function reindeer(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, c: string) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
  ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.ellipse(0, -22, 22, 10, 0, 0, 7); ctx.fill()
  for (const lx of [-15, -8, 9, 16]) { ctx.beginPath(); ctx.moveTo(lx, -16); ctx.lineTo(lx, 0); ctx.stroke() }
  ctx.beginPath(); ctx.moveTo(16, -26); ctx.lineTo(24, -42); ctx.lineWidth = 7; ctx.stroke(); ctx.lineWidth = 3
  ctx.beginPath(); ctx.ellipse(29, -44, 8, 5, 0.3, 0, 7); ctx.fill()
  ctx.beginPath(); ctx.moveTo(24, -48); ctx.lineTo(18, -62); ctx.moveTo(21, -55); ctx.lineTo(13, -58); ctx.moveTo(26, -48); ctx.lineTo(30, -63); ctx.moveTo(28, -56); ctx.lineTo(36, -60); ctx.stroke()
  ctx.restore()
}

function igloo(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save(); ctx.translate(x, y)
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 48, Math.PI, 0); ctx.fill()
  ctx.strokeStyle = '#C9BBF5'; ctx.lineWidth = 2; ctx.beginPath()
  for (const yy of [-16, -32]) { const r = Math.sqrt(48 * 48 - yy * yy); ctx.moveTo(-r, yy); ctx.lineTo(r, yy) }
  ctx.stroke()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(30, -18); ctx.arc(46, -18, 16, Math.PI, 0); ctx.lineTo(62, 0); ctx.fill()
  ctx.fillStyle = '#250F6B'; ctx.beginPath(); ctx.moveTo(36, 0); ctx.lineTo(36, -14); ctx.arc(46, -14, 10, Math.PI, 0); ctx.lineTo(56, 0); ctx.fill()
  ctx.restore()
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) }
  ctx.fill()
}

function drawObstacle(ctx: CanvasRenderingContext2D, o: Obstacle, x: number) {
  if (o.t === 'gift') {
    const w = o.w * S, h = o.h * S, c = GIFT[o.c], rib = o.c === 1 ? '#250F6B' : '#04F06A'
    ctx.fillStyle = 'rgba(37,15,107,.18)'; ctx.beginPath(); ctx.ellipse(x, GY + 4, w * 0.6, 8, 0, 0, 7); ctx.fill()
    ctx.fillStyle = c; ctx.fillRect(x - w / 2, GY - h, w, h)
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x - w / 2, GY - h, w * 0.35, h)
    ctx.fillStyle = rib; ctx.fillRect(x - 7, GY - h, 14, h); ctx.fillRect(x - w / 2, GY - h * 0.55, w, 12)
    ctx.fillStyle = '#fff'; ctx.fillRect(x - w / 2 - 4, GY - h - 12, w + 8, 14)
    ctx.fillStyle = rib; ctx.fillRect(x - 7, GY - h - 12, 14, 14)
    ctx.beginPath(); ctx.ellipse(x - 16, GY - h - 20, 16, 10, -0.4, 0, 7); ctx.ellipse(x + 16, GY - h - 20, 16, 10, 0.4, 0, 7); ctx.fill()
  } else if (o.t === 'tree') {
    const w = o.w * S, h = o.h * S
    ctx.fillStyle = 'rgba(37,15,107,.18)'; ctx.beginPath(); ctx.ellipse(x, GY + 4, w * 0.55, 8, 0, 0, 7); ctx.fill()
    ctx.fillStyle = '#130835'; ctx.fillRect(x - 8, GY - 20, 16, 20)
    for (let k = 0; k < 3; k++) {
      const top = GY - h + k * h * 0.24, bw = w * (0.55 + k * 0.22)
      ctx.fillStyle = k % 2 ? '#250F6B' : '#1C0B50'
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + bw / 2, top + h * 0.42); ctx.lineTo(x - bw / 2, top + h * 0.42); ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,.85)'
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + bw * 0.12, top + h * 0.08); ctx.lineTo(x - bw * 0.12, top + h * 0.08); ctx.fill()
    }
    for (const [fy, fx, c] of [[0.35, -0.18, '#04F06A'], [0.55, 0.2, '#F49AC1'], [0.72, -0.25, '#4682B4'], [0.82, 0.28, '#04F06A']] as const) {
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + fx * w, GY - h + fy * h, 6, 0, 7); ctx.fill()
    }
    ctx.fillStyle = '#FFD166'; star(ctx, x, GY - h - 6, 12)
  } else {
    const r = o.r * S, pulse = o.hitT ? 1 + o.hitT * 0.5 : 1
    ctx.save(); ctx.translate(x, GY - r); ctx.scale(pulse, pulse)
    ctx.lineWidth = r * 0.42; ctx.strokeStyle = '#027835'; ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, 7); ctx.stroke()
    ctx.lineWidth = r * 0.14; ctx.strokeStyle = '#04F06A'; ctx.setLineDash([8, 10]); ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, 7); ctx.stroke(); ctx.setLineDash([])
    for (let k = 0; k < 6; k++) { const a = k * 1.05; ctx.fillStyle = k % 2 ? '#fff' : '#D62839'; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, 4.5, 0, 7); ctx.fill() }
    ctx.fillStyle = '#D62839'; ctx.beginPath(); ctx.moveTo(0, r * 0.6); ctx.lineTo(-r * 0.45, r * 0.95); ctx.lineTo(-r * 0.3, r * 0.55); ctx.lineTo(r * 0.3, r * 0.55); ctx.lineTo(r * 0.45, r * 0.95); ctx.fill()
    ctx.restore()
  }
}

function cane(ctx: CanvasRenderingContext2D, len: number) {
  ctx.lineCap = 'round'; ctx.lineWidth = 12
  const path = () => { ctx.beginPath(); ctx.moveTo(0, len); ctx.lineTo(0, 0); ctx.arc(-16, 0, 16, 0, Math.PI, true) }
  ctx.strokeStyle = '#fff'; path(); ctx.stroke()
  ctx.strokeStyle = '#D62839'; ctx.setLineDash([10, 10]); path(); ctx.stroke(); ctx.setLineDash([])
}

/** Le personnage en costume de Père Noël, avec bonnet, et son sucre d'orge. */
function drawSanta(ctx: CanvasRenderingContext2D, x: number, face: HTMLCanvasElement, mode: Mode, swing: number) {
  const y = GY, sw = mode === 'swing' ? Math.min(1, swing) : mode === 'aim' || mode === 'power' || mode === 'intro' ? 0 : 1
  ctx.fillStyle = 'rgba(37,15,107,.2)'; ctx.beginPath(); ctx.ellipse(x, y + 3, 42, 9, 0, 0, 7); ctx.fill()
  ctx.fillStyle = '#130835'; ctx.fillRect(x - 20, y - 34, 16, 34); ctx.fillRect(x + 4, y - 34, 16, 34); ctx.fillRect(x - 24, y - 10, 22, 10); ctx.fillRect(x + 2, y - 10, 24, 10)
  ctx.fillStyle = '#D62839'; ctx.beginPath(); ctx.roundRect(x - 34, y - 104, 68, 76, [26, 26, 14, 14]); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.fillRect(x - 34, y - 38, 68, 12); ctx.fillRect(x - 6, y - 100, 12, 64)
  ctx.fillStyle = '#130835'; ctx.fillRect(x - 34, y - 66, 68, 10)
  ctx.fillStyle = '#FFD166'; ctx.fillRect(x - 8, y - 68, 16, 14); ctx.fillStyle = '#130835'; ctx.fillRect(x - 4, y - 64, 8, 6)
  const hs = 84, hx = x - hs / 2, hy = y - 104 - hs + 12
  ctx.drawImage(face, hx, hy, hs, hs)
  ctx.fillStyle = '#D62839'
  ctx.beginPath(); ctx.moveTo(hx + 4, hy + 20); ctx.quadraticCurveTo(x, hy - 34, hx + hs + 2, hy + 20); ctx.closePath(); ctx.fill()
  ctx.beginPath(); ctx.moveTo(x - 4, hy - 12); ctx.quadraticCurveTo(x + 40, hy - 32, x + 52, hy + 10); ctx.lineTo(x + 40, hy + 14); ctx.quadraticCurveTo(x + 30, hy - 10, x + 4, hy); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(hx - 2, hy + 12, hs + 4, 14, 7); ctx.fill()
  ctx.beginPath(); ctx.arc(x + 48, hy + 14, 9, 0, 7); ctx.fill()
  const a0 = 2.5, a1 = -0.35, a = a0 + (a1 - a0) * (sw < 0.62 ? (sw / 0.62) ** 2 : 1 - (sw - 0.62) * 0.3)
  ctx.save(); ctx.translate(x + 4, y - 78); ctx.rotate(a)
  ctx.fillStyle = '#D62839'; ctx.beginPath(); ctx.roundRect(-9, -4, 18, 30, 8); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.fillRect(-10, 22, 20, 7)
  ctx.translate(0, 30); cane(ctx, 78)
  ctx.restore()
}

function drawBauble(ctx: CanvasRenderingContext2D, x: number, y: number, b: Ball, zoom: number) {
  const r = 11 / Math.sqrt(zoom)
  ctx.fillStyle = 'rgba(37,15,107,.22)'
  const sh = Math.max(0.3, 1 - b.y / 30)
  ctx.beginPath(); ctx.ellipse(x, GY + 3, 12 * sh, 4 * sh, 0, 0, 7); ctx.fill()
  ctx.save(); ctx.translate(x, y); ctx.rotate(b.spin * 0.4)
  const g = ctx.createRadialGradient(-3, -3, 1, 0, 0, r)
  g.addColorStop(0, '#F7A8CF'); g.addColorStop(1, '#D23C78')
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill()
  ctx.strokeStyle = '#FFD166'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-r, 0); ctx.quadraticCurveTo(0, 4, r, 0); ctx.stroke()
  ctx.fillStyle = '#C9BBF5'; ctx.fillRect(-3.5, -r - 5, 7, 6)
  ctx.restore()
}

function panelSmall(ctx: CanvasRenderingContext2D, t: string, sub: string) {
  ctx.font = `800 44px ${FONT}`; ctx.textAlign = 'center'
  const w = Math.max(ctx.measureText(t).width, 480) + 60
  const g = ctx.createLinearGradient(W / 2 - w / 2, 0, W / 2 + w / 2, 0)
  g.addColorStop(0, '#6D4AFF'); g.addColorStop(1, '#D23C78')
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 330, w, 140, 22); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.fillText(t, W / 2, 392)
  ctx.font = `700 28px ${FONT}`; ctx.fillText(sub, W / 2, 440); ctx.textAlign = 'left'
}
