// Home run de Noël : la balle (tête d'un personnage) tombe, le batteur frappe au bon moment.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { GameProps } from '../types'
import { clamp, faceSprite, panel, useLoop } from '../canvas'
import { igloo, layer, reindeer, star } from '../decor'
import { rng } from '../../lib/random'
import { BALL_X, DROP_Y, STRIKE_Y, TOLERANCE, dropY, hitQuality, launch, makeField, step, type Ball, type Bonus, type BonusKind } from './physics'
import { HOMERUN_SHOTS, HOMERUN_WIN } from './def'
import '../common.css'

const W = 900, H = 900, GY = 740, S = 16, BX = 0.24 * W
const FONT = '"Plus Jakarta Sans", system-ui, sans-serif'
const MSG: Record<BonusKind | 'miss' | 'early' | 'late' | 'perfect', string[]> = {
  gift: ['Cadeau ! Ça repart !', 'Un cadeau qui donne des ailes !'],
  star: ['Étoile filante !', 'Propulsée par une étoile !'],
  cloud: ['Nuage de neige… ça freine', 'Perdue dans le nuage !'],
  snowman: ['Boing ! Le bonhomme de neige !', 'Rebond sur le bonhomme !'],
  ice: ['Verglas : ça glisse !', 'Patinoire !'],
  drift: ['Plantée dans la congère !', 'La congère a tout arrêté'],
  miss: ['Raté !', 'Dans le vent !', 'Strike !'],
  early: ['Chandelle !', 'Un peu tôt…'],
  late: ['Un peu tard…', 'Balle rasante'],
  perfect: ['Frappe parfaite !', 'En plein dans le mille !'],
}
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
type Mode = 'intro' | 'wait' | 'pitch' | 'fly' | 'whiff' | 'landed' | 'end'

export default function Homerun({ seed, character, characters, onFinish }: GameProps) {
  const field = useMemo(() => makeField(seed), [seed])
  const ballChar = useMemo(() => {
    const others = characters.filter((c) => c.id !== character?.id)
    const r = rng(seed ^ 0xba11)
    return others.length ? others[Math.floor(r() * others.length)] : null
  }, [seed, characters, character])
  const faces = useMemo(() => ({ bat: faceSprite(character), ball: faceSprite(ballChar) }), [character, ballChar])
  const cv = useRef<HTMLCanvasElement>(null)
  const finishRef = useRef(onFinish)
  finishRef.current = onFinish
  const st = useRef({
    mode: 'intro' as Mode, shot: 1, shots: [] as number[], t: 0, camX: -BX, zoom: 1,
    waitUntil: 0, dropAt: 0, swingAt: -1, used: new Set<number>(),
    ball: null as Ball | null, py: DROP_Y, msg: null as null | { t: string; k: number },
    shake: 0, trail: [] as { x: number; y: number }[], sparks: [] as { x: number; y: number; vx: number; vy: number; life: number; c: string }[],
    flakes: Array.from({ length: 60 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2.4 + 0.8, s: Math.random() * 25 + 15 })),
  })
  const [mode, setModeState] = useState<Mode>('intro')
  const setMode = (m: Mode) => { st.current.mode = m; setModeState(m) }

  const startPitch = () => {
    const s = st.current
    s.ball = null; s.py = DROP_Y; s.swingAt = -1; s.used = new Set(); s.msg = null
    // Délai variable avant la chute : pas de rythme à mémoriser.
    s.waitUntil = performance.now() + 700 + Math.random() * 900
    setMode('wait')
  }

  /** Étincelles (en mètres, dans le repère du terrain). */
  const burst = (x: number, y: number, n: number, force: number) => {
    const cols = ['#FFD166', '#04F06A', '#F49AC1', '#FFFFFF']
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (6 + Math.random() * 14) * force
      st.current.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.4, c: cols[i % cols.length] })
    }
  }
  const puff = (x: number, k: number) => {
    for (let i = 0; i < 10 * k + 4; i++) st.current.sparks.push({ x, y: 0.2, vx: (Math.random() - 0.3) * 12, vy: 3 + Math.random() * 8 * k, life: 0.4 + Math.random() * 0.3, c: '#FFFFFF' })
  }

  /** Coup de batte, horodaté à l'instant exact de l'appui. */
  const swing = (at: number) => {
    const s = st.current
    if (s.mode === 'landed') return next()
    if (s.mode !== 'pitch' || s.swingAt >= 0) return
    const now = performance.now()
    const tap = Math.min(at, now)
    s.swingAt = s.t
    const err = dropY((tap - s.dropAt) / 1000) - STRIKE_Y
    const b = launch(err)
    if (!b) { s.msg = { t: pick(MSG.miss), k: 1.4 }; return }
    s.ball = b
    const kmh = Math.round(Math.hypot(b.vx, b.vy) * 3.6)
    const word = Math.abs(err) < TOLERANCE * 0.12 ? pick(MSG.perfect) : err > TOLERANCE * 0.45 ? pick(MSG.early) : err < -TOLERANCE * 0.45 ? pick(MSG.late) : 'Bien frappé !'
    s.msg = { t: `${word} ${kmh} km/h`, k: 1.4 }
    s.trail = []
    burst(b.x, b.y, 26, 1.6)
    s.shake = 0.12 + 0.3 * (hitQuality(err) ?? 0)
    setMode('fly')
  }

  const next = () => {
    const s = st.current
    s.shots.push(s.ball ? Math.max(0, s.ball.x - BALL_X) : 0)
    if (s.shot >= HOMERUN_SHOTS) {
      setMode('end')
      const total = Math.round(s.shots.reduce((a, b) => a + b, 0) * 10) / 10
      window.setTimeout(() => finishRef.current({ value: total, won: total >= HOMERUN_WIN }), 2400)
      return
    }
    s.shot++
    startPitch()
  }
  const swingRef = useRef(swing)
  swingRef.current = swing

  useEffect(() => {
    const down = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) swingRef.current(e.timeStamp) } }
    addEventListener('keydown', down)
    return () => removeEventListener('keydown', down)
  }, [])

  function update(dt: number) {
    const s = st.current
    s.t += dt
    for (const f of s.flakes) { f.y += f.s * dt; f.x += Math.sin(s.t + f.r * 3) * 6 * dt; if (f.y > H) { f.y = -4; f.x = Math.random() * W } }
    const now = performance.now()
    if (s.mode === 'wait' && now >= s.waitUntil) { s.dropAt = now; setMode('pitch') }
    if (s.mode === 'pitch') {
      s.py = dropY((now - s.dropAt) / 1000)
      if (s.py <= 0.4) {
        s.py = 0.4
        if (s.swingAt < 0) s.msg = { t: pick(MSG.miss), k: 1.4 }
        setMode('whiff')
        window.setTimeout(() => { if (st.current.mode === 'whiff') setMode('landed') }, 700)
      }
    }
    if (s.mode === 'fly' && s.ball) {
      const steps = 8, h = (dt * 1.6) / steps
      for (let i = 0; i < steps && s.mode === 'fly'; i++) {
        const vy0 = s.ball.vy
        const r = step(s.ball, field, s.used, h)
        if (r.hit) {
          s.msg = { t: pick(MSG[r.hit]), k: 1.5 }
          if (r.hit !== 'ice') { burst(s.ball.x, s.ball.y, 18, 1.2); s.shake = Math.max(s.shake, r.hit === 'cloud' || r.hit === 'drift' ? 0.15 : 0.25) }
        }
        // Gerbe de neige à chaque rebond.
        if (vy0 < -3 && s.ball.vy > 0 && s.ball.y <= 0.01) puff(s.ball.x, Math.min(1, -vy0 / 20))
        if (r.stopped) setMode('landed')
      }
    }
    if (s.msg && (s.msg.k -= dt) <= 0) s.msg = null
    const bx = s.ball ? s.ball.x : 0, by = s.ball ? s.ball.y : 0
    // Caméra : suit la balle en anticipant sa course, et recule quand elle monte ou file vite.
    const vx = s.ball && s.mode === 'fly' ? s.ball.vx : 0
    const tx = Math.max(0, bx - BALL_X) * S - BX + clamp(vx * 4, 0, 220)
    s.camX += (tx - s.camX) * Math.min(1, dt * (s.mode === 'fly' ? 10 : 4))
    const tz = clamp((GY - 180) / (by * S + 200), 0.3, 1) * (1 - clamp(vx / 200, 0, 0.15))
    s.zoom += (tz - s.zoom) * Math.min(1, dt * 5)
    if (s.ball && s.mode === 'fly') { s.trail.push({ x: s.ball.x, y: s.ball.y }); if (s.trail.length > 18) s.trail.shift() }
    else if (s.trail.length) s.trail.shift()
    for (const p of s.sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 18 * dt; p.life -= dt }
    s.sparks = s.sparks.filter((p) => p.life > 0)
    s.shake = Math.max(0, s.shake - dt)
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
    for (let k = 0; k < 2; k++) {
      const base = 170 + k * 50
      ctx.beginPath(); ctx.moveTo(0, base)
      for (let x = 0; x <= W; x += 40) ctx.lineTo(x, base + Math.sin(x / 170 + s.t * 0.5 + k) * 26)
      ctx.lineTo(W, base + 100); ctx.lineTo(0, base + 100); ctx.closePath()
      const a = ctx.createLinearGradient(0, base - 30, 0, base + 100)
      const col = k ? '210,60,170' : '4,240,150'
      a.addColorStop(0, `rgba(${col},0)`); a.addColorStop(0.4, `rgba(${col},.18)`); a.addColorStop(1, `rgba(${col},0)`)
      ctx.fillStyle = a; ctx.fill()
    }
    // Décor en parallaxe : sapins lumineux, chalets, rennes.
    layer(W, s.camX, 0.1, 260, (x, i) => {
      const y = GY - 50, h = 150 + ((i * 53) % 90)
      ctx.fillStyle = '#896BE9'; ctx.globalAlpha = 0.5
      ctx.beginPath(); ctx.moveTo(x - 150, y); ctx.lineTo(x, y - h); ctx.lineTo(x + 150, y); ctx.fill()
      ctx.globalAlpha = 1
    })
    ctx.fillStyle = '#E9E4FB'; ctx.beginPath(); ctx.moveTo(0, GY - 40)
    for (let x = 0; x <= W; x += 60) ctx.lineTo(x, GY - 40 + Math.sin((x + s.camX * 0.25) / 140) * 10)
    ctx.lineTo(W, GY); ctx.lineTo(0, GY); ctx.fill()
    layer(W, s.camX, 0.3, 300, (x, i) => {
      const y = GY - 36
      if (i % 3 === 0) chalet(ctx, x, y, s.t)
      else if (i % 3 === 1) { reindeer(ctx, x - 30, y, 1, '#250F6B'); reindeer(ctx, x + 40, y + 2, 0.8, '#331595') }
      else if (i % 2) igloo(ctx, x, y)
      else lightTree(ctx, x, y, s.t)
    })

    // Terrain, avec zoom arrière quand la balle monte.
    ctx.save()
    const z = s.zoom
    const sh = s.shake * 40
    ctx.translate(BX * (1 - z) + (Math.random() - 0.5) * sh, GY * (1 - z) + (Math.random() - 0.5) * sh); ctx.scale(z, z)
    const sg = ctx.createLinearGradient(0, GY, 0, H)
    sg.addColorStop(0, '#FFFFFF'); sg.addColorStop(1, '#E9E4FB')
    ctx.fillStyle = sg; ctx.fillRect(-W, GY, W * 6, H * 3)
    ctx.font = `700 ${Math.round(30 / z)}px ${FONT}`; ctx.textAlign = 'center'
    const stepM = z < 0.6 ? 50 : 25
    const from = Math.floor(s.camX / S / stepM) * stepM - 2 * stepM, to = from + W / z / S + 4 * stepM
    for (let m = Math.max(stepM, from); m < to; m += stepM) { const x = WX(m); ctx.fillStyle = '#C9BBF5'; ctx.fillRect(x - 2 / z, GY, 4 / z, 22 / z); ctx.fillStyle = '#250F6B'; ctx.fillText(`${m} m`, x, GY + 58 / z) }
    ctx.textAlign = 'left'
    field.forEach((f, i) => { const x = WX(f.x); if (x > -300 && x < W / z + 300) drawBonus(ctx, f, x, WY(f.y), s.used.has(i), s.t) })
    // Zone de frappe pendant le lancer.
    if (s.mode === 'wait' || s.mode === 'pitch') {
      const x = WX(BALL_X), y = WY(STRIKE_Y)
      ctx.fillStyle = 'rgba(4,240,106,.16)'; ctx.fillRect(x - 46, y - TOLERANCE * S, 92, TOLERANCE * S * 2)
      ctx.strokeStyle = 'rgba(4,240,106,.8)'; ctx.lineWidth = 3; ctx.strokeRect(x - 46, y - TOLERANCE * S, 92, TOLERANCE * S * 2)
      ctx.fillStyle = 'rgba(4,240,106,.45)'; ctx.fillRect(x - 46, y - TOLERANCE * S * 0.25, 92, TOLERANCE * S * 0.5)
      ctx.strokeStyle = '#04F06A'; ctx.lineWidth = 3; ctx.setLineDash([8, 8])
      ctx.beginPath(); ctx.moveTo(x - 60, y); ctx.lineTo(x + 60, y); ctx.stroke(); ctx.setLineDash([])
    }
    const swingT = s.swingAt >= 0 ? s.t - s.swingAt : -1
    drawBatter(ctx, WX(-0.6), faces.bat, swingT)
    if (s.mode === 'wait' || s.mode === 'pitch' || s.mode === 'whiff' || (s.mode === 'landed' && !s.ball)) {
      const wob = s.mode === 'wait' ? Math.sin(s.t * 8) * 4 : 0
      drawBall(ctx, WX(BALL_X) + wob, WY(s.py), faces.ball, s.t * 0.6, 1)
    } else if (s.ball) {
      // Traînée lumineuse et lignes de vitesse derrière la balle.
      s.trail.forEach((p, i) => {
        const a = (i + 1) / s.trail.length
        ctx.fillStyle = `rgba(255,209,102,${a * 0.5})`
        ctx.beginPath(); ctx.arc(WX(p.x), WY(p.y), 8 + a * 18, 0, 7); ctx.fill()
      })
      if (s.mode === 'fly' && s.ball.vx > 25) {
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 4; ctx.lineCap = 'round'
        for (let k = 0; k < 4; k++) {
          const yy = WY(s.ball.y) + (k - 1.5) * 16, len = 40 + s.ball.vx * 1.6
          ctx.beginPath(); ctx.moveTo(WX(s.ball.x) - 44 - ((s.t * 900 + k * 37) % 30), yy); ctx.lineTo(WX(s.ball.x) - 44 - len, yy); ctx.stroke()
        }
      }
      drawBall(ctx, WX(s.ball.x), WY(s.ball.y), faces.ball, s.ball.spin, z)
    }
    for (const p of s.sparks) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(WX(p.x), WY(p.y), 7, 0, 7); ctx.fill() }
    ctx.globalAlpha = 1
    ctx.restore()

    ctx.globalAlpha = 0.75; ctx.fillStyle = '#fff'
    for (const f of s.flakes) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill() }
    ctx.globalAlpha = 1
    if (s.ball && s.mode === 'fly') {
      const sy = GY * (1 - z) + z * WY(s.ball.y)
      if (sy < 40) {
        const sx = BX * (1 - z) + z * WX(s.ball.x)
        ctx.fillStyle = '#04F06A'; ctx.beginPath(); ctx.moveTo(sx, 160); ctx.lineTo(sx - 18, 190); ctx.lineTo(sx + 18, 190); ctx.fill()
        ctx.font = `700 28px ${FONT}`; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(`${s.ball.y.toFixed(0)} m`, sx, 222); ctx.textAlign = 'left'
      }
    }
    // Tableau de bord.
    const cur = s.ball ? Math.max(0, s.ball.x - BALL_X) : 0
    const total = s.shots.reduce((a, b) => a + b, 0) + (s.mode === 'end' ? 0 : cur)
    ctx.fillStyle = 'rgba(19,8,53,.6)'; ctx.beginPath(); ctx.roundRect(20, 20, 500, 124, 18); ctx.fill()
    ctx.fillStyle = '#fff'; ctx.font = `700 30px ${FONT}`; ctx.fillText(`Coup ${Math.min(s.shot, HOMERUN_SHOTS)} / ${HOMERUN_SHOTS}`, 40, 62)
    for (let i = 0; i < HOMERUN_SHOTS; i++) { ctx.fillStyle = i < s.shots.length ? '#04F06A' : i === s.shots.length ? '#fff' : 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(268 + i * 40, 52, 12, 0, 7); ctx.fill() }
    ctx.fillStyle = '#fff'; ctx.font = `800 44px ${FONT}`; ctx.fillText(`${total.toFixed(1)} m`, 40, 122)
    ctx.font = `600 24px ${FONT}`; ctx.fillStyle = '#C9BBF5'; ctx.fillText(`objectif ${HOMERUN_WIN} m`, 290, 120)
    if (s.mode === 'wait' || s.mode === 'pitch') {
      const txt = s.mode === 'wait' ? 'Attention…' : 'Frappez dans la zone verte !'
      ctx.font = `800 34px ${FONT}`; ctx.textAlign = 'center'
      const w = ctx.measureText(txt).width + 44
      ctx.fillStyle = 'rgba(19,8,53,.6)'; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2 + 120, 170, w, 62, 16); ctx.fill()
      ctx.fillStyle = '#04F06A'; ctx.fillText(txt, W / 2 + 120, 214); ctx.textAlign = 'left'
    }
    if (s.msg) {
      ctx.font = `800 36px ${FONT}`; ctx.textAlign = 'center'
      const w = ctx.measureText(s.msg.t).width + 48
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 250, w, 66, 18); ctx.fill()
      ctx.fillStyle = '#250F6B'; ctx.fillText(s.msg.t, W / 2, 296); ctx.textAlign = 'left'
    }
    if (s.mode === 'landed') panelSmall(ctx, `Coup ${s.shot} : ${cur.toFixed(1)} m`, s.shot < HOMERUN_SHOTS ? 'Touchez pour le coup suivant' : 'Touchez pour le score final')
    if (s.mode === 'end') {
      const tot = s.shots.reduce((a, b) => a + b, 0)
      panel(ctx, W, H, tot >= HOMERUN_WIN ? 'Objectif atteint !' : 'Partie terminée', [`Distance totale : ${tot.toFixed(1)} m`, s.shots.map((d) => `${d.toFixed(0)} m`).join(' + ')])
    }
  }

  useLoop((dt) => { update(dt); draw() })

  const label = mode === 'landed' ? 'Coup suivant' : mode === 'end' ? 'Terminé' : mode === 'fly' || mode === 'whiff' ? 'En vol…' : 'Frapper !'
  return (
    <div className="game">
      <div className="cgame__stage">
        <canvas ref={cv} width={W} height={H} onPointerDown={(e) => { e.preventDefault(); swing(e.timeStamp) }} />
        {mode === 'intro' && (
          <div className="stage__overlay">
            <p className="strong" style={{ color: '#fff', margin: 0 }}>{character ? character.name : 'Le batteur'} à la batte{ballChar ? `, ${ballChar.name} en guise de balle` : ''}</p>
            <p className="stage__keys">La balle tombe : touchez l'écran (ou Espace) quand elle passe dans la zone verte. {HOMERUN_SHOTS} coups, les distances s'additionnent. Objectif {HOMERUN_WIN} m.</p>
            <button className="btn btn--grad" onClick={startPitch}>Commencer</button>
          </div>
        )}
      </div>
      <div className="cgame__pad">
        <button className="cgame__btn is-main" disabled={mode !== 'wait' && mode !== 'pitch' && mode !== 'landed'} onPointerDown={(e) => { e.preventDefault(); swing(e.timeStamp) }}>
          {label}
        </button>
      </div>
    </div>
  )
}

function chalet(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  ctx.fillStyle = '#331595'; ctx.fillRect(x - 40, y - 46, 80, 46)
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - 52, y - 44); ctx.lineTo(x, y - 84); ctx.lineTo(x + 52, y - 44); ctx.fill()
  ctx.fillStyle = Math.sin(t * 2 + x) > -0.6 ? '#FFD166' : '#C9A040'
  ctx.fillRect(x - 26, y - 34, 16, 16); ctx.fillRect(x + 10, y - 34, 16, 16)
}

function lightTree(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  ctx.fillStyle = '#1C0B50'; ctx.beginPath(); ctx.moveTo(x, y - 96); ctx.lineTo(x + 34, y); ctx.lineTo(x - 34, y); ctx.fill()
  const cols = ['#04F06A', '#F49AC1', '#FFD166', '#4682B4']
  for (let k = 0; k < 7; k++) { ctx.fillStyle = cols[(k + Math.floor(t * 2)) % 4]; ctx.beginPath(); ctx.arc(x + Math.sin(k * 2.1) * (6 + k * 3.5), y - 82 + k * 12, 3.5, 0, 7); ctx.fill() }
  ctx.fillStyle = '#FFD166'; star(ctx, x, y - 98, 9)
}

function gift(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, c: string) {
  ctx.fillStyle = c; ctx.fillRect(x - s, y - s, s * 2, s * 2)
  ctx.fillStyle = '#FFD166'; ctx.fillRect(x - s * 0.2, y - s, s * 0.4, s * 2); ctx.fillRect(x - s, y - s * 0.2, s * 2, s * 0.4)
  ctx.beginPath(); ctx.ellipse(x - s * 0.4, y - s * 1.15, s * 0.45, s * 0.28, -0.4, 0, 7); ctx.ellipse(x + s * 0.4, y - s * 1.15, s * 0.45, s * 0.28, 0.4, 0, 7); ctx.fill()
}

function drawBonus(ctx: CanvasRenderingContext2D, f: Bonus, x: number, y: number, used: boolean, t: number) {
  ctx.save()
  if (used && f.kind !== 'ice') ctx.globalAlpha = 0.3
  if (f.kind === 'gift') {
    const bob = Math.sin(t * 3 + f.x) * 6
    ctx.fillStyle = 'rgba(255,209,102,.25)'; ctx.beginPath(); ctx.arc(x, y + bob, 40, 0, 7); ctx.fill()
    gift(ctx, x, y + bob, 22, '#D23C78')
  } else if (f.kind === 'star') {
    ctx.strokeStyle = 'rgba(255,209,102,.5)'; ctx.lineWidth = 6; ctx.lineCap = 'round'
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x - 30, y + (k - 1) * 10); ctx.lineTo(x - 90 - k * 14, y + (k - 1) * 18); ctx.stroke() }
    ctx.fillStyle = '#FFD166'; ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2); star(ctx, 0, 0, 30); ctx.restore()
  } else if (f.kind === 'cloud') {
    ctx.fillStyle = 'rgba(160,170,200,.9)'
    for (const [dx, dy, r] of [[-30, 6, 26], [0, -8, 32], [30, 6, 26], [0, 12, 24]] as const) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 7); ctx.fill() }
    ctx.fillStyle = '#fff'
    for (let k = 0; k < 5; k++) { const fy = (t * 40 + k * 13) % 50; ctx.beginPath(); ctx.arc(x - 30 + k * 15, y + 30 + fy, 3, 0, 7); ctx.fill() }
  } else if (f.kind === 'snowman') {
    ctx.fillStyle = 'rgba(37,15,107,.18)'; ctx.beginPath(); ctx.ellipse(x, GY + 4, 34, 8, 0, 0, 7); ctx.fill()
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#C9BBF5'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.arc(x, GY - 24, 26, 0, 7); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.arc(x, GY - 64, 18, 0, 7); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#250F6B'; ctx.fillRect(x - 15, GY - 86, 30, 6); ctx.fillRect(x - 10, GY - 104, 20, 20)
    ctx.beginPath(); ctx.arc(x - 6, GY - 68, 2.5, 0, 7); ctx.arc(x + 6, GY - 68, 2.5, 0, 7); ctx.fill()
    ctx.fillStyle = '#F28C28'; ctx.beginPath(); ctx.moveTo(x, GY - 64); ctx.lineTo(x + 16, GY - 61); ctx.lineTo(x, GY - 59); ctx.fill()
    ctx.fillStyle = '#D23C78'; ctx.fillRect(x - 18, GY - 48, 36, 7)
    ctx.strokeStyle = '#04C46A'; ctx.lineWidth = 3; ctx.setLineDash([4, 4])
    ctx.beginPath(); ctx.moveTo(x - 30, GY - 2); ctx.lineTo(x - 22, GY - 10); ctx.lineTo(x - 30, GY - 18); ctx.stroke(); ctx.setLineDash([])
  } else if (f.kind === 'ice') {
    const w = f.w * S
    const g = ctx.createLinearGradient(x - w, 0, x + w, 0)
    g.addColorStop(0, 'rgba(120,200,255,.2)'); g.addColorStop(0.5, 'rgba(120,200,255,.75)'); g.addColorStop(1, 'rgba(120,200,255,.2)')
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, GY + 6, w, 10, 0, 0, 7); ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x + k * w * 0.35 - 10, GY + 8); ctx.lineTo(x + k * w * 0.35 + 10, GY + 2); ctx.stroke() }
  } else {
    const w = f.w * S
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#C9BBF5'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(x - w - 16, GY); ctx.quadraticCurveTo(x - w * 0.6, GY - 34, x, GY - 30); ctx.quadraticCurveTo(x + w * 0.6, GY - 34, x + w + 16, GY); ctx.closePath(); ctx.fill(); ctx.stroke()
  }
  ctx.restore()
}

function cane(ctx: CanvasRenderingContext2D, len: number) {
  ctx.lineCap = 'round'
  ctx.lineWidth = 10; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, len * 0.35); ctx.stroke()
  ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(0, len * 0.35); ctx.lineTo(0, len); ctx.stroke()
  ctx.strokeStyle = '#D62839'; ctx.setLineDash([9, 9])
  ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, len * 0.35); ctx.stroke()
  ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(0, len * 0.35); ctx.lineTo(0, len); ctx.stroke(); ctx.setLineDash([])
}

/** Le batteur, en parka et bonnet, avec une batte en sucre d'orge. swingT : temps depuis le coup (-1 : en garde). */
function drawBatter(ctx: CanvasRenderingContext2D, x: number, face: HTMLCanvasElement, swingT: number) {
  const y = GY
  ctx.fillStyle = 'rgba(37,15,107,.2)'; ctx.beginPath(); ctx.ellipse(x, y + 3, 44, 9, 0, 0, 7); ctx.fill()
  ctx.fillStyle = '#130835'; ctx.fillRect(x - 22, y - 36, 17, 36); ctx.fillRect(x + 5, y - 36, 17, 36)
  ctx.fillStyle = '#04C46A'; ctx.beginPath(); ctx.roundRect(x - 34, y - 106, 68, 76, [26, 26, 14, 14]); ctx.fill()
  ctx.fillStyle = '#027835'; ctx.fillRect(x - 34, y - 44, 68, 10)
  ctx.fillStyle = '#fff'; ctx.font = `800 26px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('25', x, y - 58); ctx.textAlign = 'left'
  ctx.fillStyle = '#D23C78'; ctx.fillRect(x - 30, y - 110, 60, 12)
  const hs = 84, hx = x - hs / 2, hy = y - 106 - hs + 12
  ctx.drawImage(face, hx, hy, hs, hs)
  ctx.fillStyle = '#6D4AFF'; ctx.beginPath(); ctx.moveTo(hx + 6, hy + 22); ctx.quadraticCurveTo(x, hy - 28, hx + hs - 6, hy + 22); ctx.closePath(); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(hx + 2, hy + 14, hs - 4, 12, 6); ctx.fill()
  ctx.beginPath(); ctx.arc(x, hy - 10, 10, 0, 7); ctx.fill()
  // Batte : en garde au-dessus de l'épaule, puis balayage rapide vers l'avant.
  // Angle de la batte (0 = vers l'avant) : en garde vers l'arrière, à l'horizontale au contact, puis accompagnement.
  const k = swingT < 0 ? 0 : Math.min(1, swingT / 0.11)
  const phi = -2.2 + k * 3.9
  ctx.save(); ctx.translate(x + 18, y - 76); ctx.rotate(phi - Math.PI / 2)
  ctx.fillStyle = '#04C46A'; ctx.beginPath(); ctx.roundRect(-9, -4, 18, 26, 8); ctx.fill()
  ctx.translate(0, 22); cane(ctx, 96)
  ctx.restore()
}

function drawBall(ctx: CanvasRenderingContext2D, x: number, y: number, face: HTMLCanvasElement, spin: number, zoom: number) {
  const r = 30 / Math.sqrt(zoom)
  ctx.fillStyle = 'rgba(37,15,107,.22)'
  const sh = Math.max(0.3, 1 - (GY - y) / 600)
  ctx.beginPath(); ctx.ellipse(x, GY + 3, 20 * sh, 5 * sh, 0, 0, 7); ctx.fill()
  ctx.save(); ctx.translate(x, y); ctx.rotate(spin)
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill()
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r - 2, 0, 7); ctx.clip()
  ctx.drawImage(face, -r * 1.05, -r * 1.05, r * 2.1, r * 2.1); ctx.restore()
  ctx.strokeStyle = '#D62839'; ctx.lineWidth = 2.5; ctx.setLineDash([4, 4])
  ctx.beginPath(); ctx.arc(-r * 1.55, 0, r * 1.1, -0.75, 0.75); ctx.stroke()
  ctx.beginPath(); ctx.arc(r * 1.55, 0, r * 1.1, Math.PI - 0.75, Math.PI + 0.75); ctx.stroke(); ctx.setLineDash([])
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
