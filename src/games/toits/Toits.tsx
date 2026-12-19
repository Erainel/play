// La Tournée des toits : jeu de plateforme original, dans l'esprit de celui du calendrier de l'avent.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { GameProps } from '../types'
import { clamp, faceSprite, panel, useLoop } from '../canvas'
import { CHECKPOINT, LW, ROWS, SLEIGH, T, isSolid, makeLevel, moveBody, type Body } from './level'
import { TOITS_GIFTS_WIN, TOITS_LIVES, TOITS_TIME, toitsScore } from './def'
import '../common.css'

const W = 768, H = ROWS * T
const FONT = '"Plus Jakarta Sans", system-ui, sans-serif'
const PW = 34, PH = 74
const FACADES = ['#3B2A7A', '#4A2466', '#2D3A78', '#552A5E', '#33296B']
type Mode = 'intro' | 'play' | 'dying' | 'goal' | 'over'
interface Snowman extends Body { alive: boolean; squash: number }

export default function Toits({ character, onFinish }: GameProps) {
  const face = useMemo(() => faceSprite(character), [character])
  const cv = useRef<HTMLCanvasElement>(null)
  const finishRef = useRef(onFinish)
  finishRef.current = onFinish
  const input = useRef({ l: false, r: false, jump: false, pressed: false })
  const st = useRef(newState())
  const [mode, setModeState] = useState<Mode>('intro')
  const setMode = (m: Mode) => { st.current.mode = m; setModeState(m) }

  function newState() {
    const level = makeLevel()
    return {
      mode: 'intro' as Mode, level, t: 0, timeLeft: TOITS_TIME, lives: TOITS_LIVES, gifts: 0, stomps: 0, cam: 0, check: false,
      p: { x: 2 * T, y: 10 * T - PH, vx: 0, vy: 0, w: PW, h: PH, face: 1, ground: false, coyote: 0, buf: 0, inv: 0, anim: 0 },
      snowmen: level.snowmen.map((c, i): Snowman => ({ x: c * T + 4, y: level.top[c] * T - 52, vx: i % 2 ? 60 : -60, vy: 0, w: 40, h: 52, alive: true, squash: 0 })),
      pops: [] as { x: number; y: number; t: number; text: string }[],
      dieT: 0, endT: 0,
      flakes: Array.from({ length: 50 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2 + 0.7, s: Math.random() * 25 + 15 })),
    }
  }

  useEffect(() => {
    const K: Record<string, 'l' | 'r' | 'jump'> = { ArrowLeft: 'l', KeyA: 'l', KeyQ: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'jump', KeyW: 'jump', KeyZ: 'jump', Space: 'jump' }
    const down = (e: KeyboardEvent) => {
      const k = K[e.code]
      if (!k) return
      e.preventDefault()
      if (k === 'jump' && !input.current.jump) input.current.pressed = true
      input.current[k] = true
    }
    const up = (e: KeyboardEvent) => { const k = K[e.code]; if (k) input.current[k] = false }
    const blur = () => { input.current = { l: false, r: false, jump: false, pressed: false } }
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', blur)
    return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', blur) }
  }, [])

  /** reached : arrivé au traîneau ; la partie n'est gagnée qu'avec assez de cadeaux. */
  const finish = (reached: boolean) => {
    const s = st.current
    const value = toitsScore(s.gifts, s.stomps, reached, s.timeLeft, s.lives)
    const won = reached && s.gifts >= TOITS_GIFTS_WIN
    setMode(reached ? 'goal' : 'over')
    window.setTimeout(() => finishRef.current({ value, won }), 2600)
  }

  const loseLife = () => {
    const s = st.current
    s.lives--
    s.dieT = 1.2
    setMode('dying')
  }

  function update(dt: number) {
    const s = st.current, l = s.level, p = s.p, inp = input.current
    for (const f of s.flakes) { f.y += f.s * dt; f.x += Math.sin(s.t + f.r * 3) * 6 * dt; if (f.y > H) { f.y = -4; f.x = Math.random() * W } }
    s.pops = s.pops.filter((o) => (o.t -= dt) > 0)
    for (const e of s.snowmen) if (!e.alive && e.squash > 0) e.squash -= dt
    if (s.mode === 'dying') {
      p.vy += 2000 * dt; p.y += p.vy * dt
      if ((s.dieT -= dt) <= 0) {
        if (s.lives <= 0) { finish(false); return }
        const c = s.check ? CHECKPOINT : 2
        Object.assign(p, { x: c * T, y: l.top[c] * T - PH, vx: 0, vy: 0, inv: 1.5, ground: false })
        s.cam = Math.max(0, p.x - W * 0.35)
        setMode('play')
      }
      return
    }
    if (s.mode !== 'play') return
    s.t += dt
    s.timeLeft = Math.max(0, s.timeLeft - dt)
    if (s.timeLeft <= 0) { s.lives = 0; finish(false); return }

    // Course : accélération, freinage, saut avec mémoire et tolérance au bord.
    const dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0), cap = 310
    if (dir) { p.vx += dir * 1500 * dt * (Math.sign(p.vx) === -dir ? 2.2 : 1); p.face = dir }
    else { const f = (p.ground ? 1700 : 400) * dt; p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f }
    p.vx = clamp(p.vx, -cap, cap)
    if (inp.pressed) p.buf = 0.14
    inp.pressed = false
    p.buf = Math.max(0, p.buf - dt)
    p.coyote = p.ground ? 0.1 : Math.max(0, p.coyote - dt)
    if (p.buf > 0 && p.coyote > 0) { p.vy = -(800 + Math.abs(p.vx) * 0.15); p.coyote = 0; p.buf = 0; p.ground = false }
    p.vy = Math.min(p.vy + (p.vy < 0 && inp.jump ? 1450 : 2800) * dt, 1100)
    const m = moveBody(l, p, dt)
    p.ground = m.ground
    if (p.x < s.cam) { p.x = s.cam; p.vx = Math.max(0, p.vx) }
    p.anim += Math.abs(p.vx) * dt * 0.035
    p.inv = Math.max(0, p.inv - dt)
    if (p.y > H + 20) { loseLife(); return }

    // Cadeaux, lanterne, traîneau.
    for (const g of l.gifts) {
      if (g.taken) continue
      const gx = g.c * T + 8, gy = g.r * T + 8
      if (p.x < gx + 32 && p.x + p.w > gx && p.y < gy + 32 && p.y + p.h > gy) { g.taken = true; s.gifts++; s.pops.push({ x: gx + 16, y: gy, t: 0.7, text: '+100' }) }
    }
    if (!s.check && p.x > CHECKPOINT * T) { s.check = true; s.pops.push({ x: p.x, y: p.y - 20, t: 1.2, text: 'Lanterne allumée !' }) }
    if (p.x + p.w > SLEIGH * T) { p.vx = 0; finish(true); return }

    // Bonshommes de neige : demi-tour au bord du toit ou contre un obstacle.
    for (const e of s.snowmen) {
      if (!e.alive || e.x < s.cam - 2 * T || e.x > s.cam + W + 2 * T) continue
      const ahead = e.vx > 0 ? Math.floor((e.x + e.w + 2) / T) : Math.floor((e.x - 2) / T)
      const feet = Math.floor((e.y + e.h + 4) / T), body = Math.floor((e.y + e.h - 8) / T)
      if (!isSolid(l, ahead, feet) || isSolid(l, ahead, body)) e.vx = -e.vx
      e.x += e.vx * dt
      if (p.x < e.x + e.w - 4 && p.x + p.w > e.x + 4 && p.y < e.y + e.h && p.y + p.h > e.y + 6) {
        if (p.vy > 60 && p.y + p.h - e.y < 30) {
          e.alive = false; e.squash = 0.5; s.stomps++
          p.vy = inp.jump ? -720 : -460
          s.pops.push({ x: e.x + 20, y: e.y, t: 0.7, text: '+50' })
        } else if (p.inv <= 0) { p.vy = -700; loseLife(); return }
      }
    }
    s.cam = clamp(s.cam + (p.x - W * 0.35 - s.cam) * Math.min(1, dt * 8), 0, LW * T - W)
    if (s.cam < p.x - W * 0.6) s.cam = p.x - W * 0.6
  }

  function draw() {
    const ctx = cv.current?.getContext('2d')
    if (!ctx) return
    const s = st.current, l = s.level, cam = s.cam
    const sky = ctx.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, '#0E0630'); sky.addColorStop(0.7, '#2A1470'); sky.addColorStop(1, '#4A2BA8')
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#fff'
    for (let i = 0; i < 45; i++) { const x = (((i * 173 - cam * 0.04) % W) + W) % W, y = (i * 89) % 300; ctx.globalAlpha = 0.35 + 0.35 * Math.sin(s.t * 2 + i); ctx.fillRect(x, y, 2.5, 2.5) }
    ctx.globalAlpha = 1
    ctx.fillStyle = '#FFF6D8'; ctx.beginPath(); ctx.arc(W - 120 - cam * 0.02, 90, 38, 0, 7); ctx.fill()
    // Silhouette de ville lointaine.
    for (let k = 0; k < 2; k++) {
      const par = k ? 0.35 : 0.15, base = H - (k ? 150 : 200)
      ctx.fillStyle = k ? '#24125E' : '#1A0D4A'
      for (let i = Math.floor((cam * par) / 70) - 1; i < (cam * par + W) / 70 + 1; i++) {
        const h = 60 + ((i * 47 + k * 13) % 90), x = i * 70 - cam * par
        ctx.fillRect(x, base - h, 62, h + 300)
        if (i % 3 === 0) { ctx.beginPath(); ctx.moveTo(x - 4, base - h); ctx.lineTo(x + 31, base - h - 28); ctx.lineTo(x + 66, base - h); ctx.fill() }
      }
    }
    ctx.save()
    ctx.translate(-Math.round(cam), 0)
    const cMin = Math.floor(cam / T) - 1, cMax = Math.ceil((cam + W) / T) + 1
    // Immeubles : façade, fenêtres, toit enneigé.
    l.buildings.forEach((b, bi) => {
      if (b.c1 < cMin || b.c0 > cMax) return
      const x0 = b.c0 * T, x1 = (b.c1 + 1) * T, y0 = b.top * T
      ctx.fillStyle = FACADES[bi % FACADES.length]; ctx.fillRect(x0, y0, x1 - x0, H - y0)
      for (let c = b.c0; c <= b.c1; c++) for (let r = b.top + 1; r < ROWS; r++) {
        const lit = (c * 7 + r * 13 + bi) % 5
        if ((c - b.c0) % 2 === 1 || c === b.c1) continue
        ctx.fillStyle = lit < 2 ? '#FFD98A' : lit < 3 ? '#F7A8CF' : 'rgba(10,5,30,.55)'
        ctx.fillRect(c * T + 12, r * T + 10, 24, 28)
      }
      ctx.fillStyle = '#7A3B5C'; ctx.fillRect(x0 - 4, y0, x1 - x0 + 8, 12)
      ctx.fillStyle = '#F4F1FF'; ctx.beginPath(); ctx.roundRect(x0 - 6, y0 - 8, x1 - x0 + 12, 14, 7); ctx.fill()
    })
    // Cheminées et guirlandes.
    for (let c = cMin; c <= cMax; c++) for (let r = 0; r < ROWS; r++) {
      if (c < 0 || c >= LW) continue
      const v = l.solid[r * LW + c]
      if (v === 2) {
        ctx.fillStyle = '#9C3D3D'; ctx.fillRect(c * T, r * T, T, T)
        ctx.strokeStyle = '#6E2626'; ctx.lineWidth = 2
        ctx.beginPath(); ctx.moveTo(c * T, r * T + 16); ctx.lineTo(c * T + T, r * T + 16); ctx.moveTo(c * T, r * T + 32); ctx.lineTo(c * T + T, r * T + 32); ctx.moveTo(c * T + 24, r * T); ctx.lineTo(c * T + 24, r * T + 16); ctx.stroke()
        if (r === 0 || l.solid[(r - 1) * LW + c] !== 2) { ctx.fillStyle = '#F4F1FF'; ctx.beginPath(); ctx.roundRect(c * T - 3, r * T - 7, T + 6, 12, 6); ctx.fill() }
      } else if (v === 3) {
        ctx.fillStyle = '#1F6E4A'; ctx.beginPath(); ctx.roundRect(c * T, r * T + 4, T, 22, 10); ctx.fill()
        ctx.fillStyle = ['#FFD166', '#F7A8CF', '#7FE0FF'][c % 3]; ctx.beginPath(); ctx.arc(c * T + 24, r * T + 26, 6, 0, 7); ctx.fill()
      }
    }
    // Lanterne de reprise et traîneau.
    drawLantern(ctx, CHECKPOINT * T + 10, l.top[CHECKPOINT] * T, s.check, s.t)
    drawSleigh(ctx, SLEIGH * T, l.top[SLEIGH] * T, s.t)
    // Cadeaux.
    for (const g of l.gifts) {
      if (g.taken || g.c < cMin || g.c > cMax) continue
      const x = g.c * T + 8, y = g.r * T + 8 + Math.sin(s.t * 3 + g.c) * 3
      ctx.fillStyle = ['#D23C78', '#04C46A', '#6D4AFF', '#FFB020'][g.c % 4]; ctx.fillRect(x, y + 6, 32, 26)
      ctx.fillStyle = '#fff'; ctx.fillRect(x + 13, y + 6, 6, 26); ctx.fillRect(x, y + 16, 32, 5)
      ctx.beginPath(); ctx.ellipse(x + 10, y + 3, 7, 5, -0.4, 0, 7); ctx.ellipse(x + 22, y + 3, 7, 5, 0.4, 0, 7); ctx.fill()
    }
    for (const e of s.snowmen) if (e.alive || e.squash > 0) drawSnowman(ctx, e, s.t)
    const p = s.p
    if (!(p.inv > 0 && Math.floor(p.inv * 12) % 2)) drawRunner(ctx, p, face, s.mode === 'dying')
    ctx.font = `800 26px ${FONT}`; ctx.textAlign = 'center'
    for (const o of s.pops) { ctx.globalAlpha = Math.min(1, o.t * 2); ctx.fillStyle = '#fff'; ctx.fillText(o.text, o.x, o.y - (1 - o.t) * 40) }
    ctx.globalAlpha = 1; ctx.textAlign = 'left'
    ctx.restore()
    ctx.fillStyle = 'rgba(255,255,255,.75)'
    for (const f of s.flakes) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill() }
    // Tableau de bord.
    ctx.fillStyle = 'rgba(14,6,48,.6)'; ctx.beginPath(); ctx.roundRect(14, 14, W - 28, 58, 16); ctx.fill()
    ctx.font = `800 30px ${FONT}`; ctx.fillStyle = '#fff'
    ctx.fillText('♥'.repeat(Math.max(0, s.lives)) + '♡'.repeat(Math.max(0, TOITS_LIVES - s.lives)), 32, 54)
    ctx.textAlign = 'center'; ctx.fillStyle = s.gifts >= TOITS_GIFTS_WIN ? '#7CF0B0' : '#fff'; ctx.fillText(`🎁 ${s.gifts}/${TOITS_GIFTS_WIN}`, W / 2, 54)
    ctx.textAlign = 'right'; ctx.fillStyle = s.timeLeft < 20 ? '#FF8FA3' : '#fff'; ctx.fillText(`${Math.ceil(s.timeLeft)} s`, W - 32, 54); ctx.textAlign = 'left'
    // Barre de progression vers le traîneau.
    ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(32, 82, W - 64, 6)
    ctx.fillStyle = '#FFD166'; ctx.fillRect(32, 82, (W - 64) * clamp(p.x / (SLEIGH * T), 0, 1), 6)
    if (s.mode === 'goal') panel(ctx, W, H, s.gifts >= TOITS_GIFTS_WIN ? 'Tournée réussie !' : 'Il manque des cadeaux', [`${s.gifts} cadeaux · ${s.stomps} bonshommes`, `${toitsScore(s.gifts, s.stomps, true, s.timeLeft, s.lives).toLocaleString('fr-FR')} points`])
    if (s.mode === 'over') panel(ctx, W, H, s.timeLeft <= 0 ? 'Temps écoulé' : 'Tournée ratée', [`${s.gifts} cadeaux · ${s.stomps} bonshommes`, `${toitsScore(s.gifts, s.stomps, false, 0, 0).toLocaleString('fr-FR')} points`])
  }

  useLoop((dt) => { update(dt); draw() })

  const hold = (k: 'l' | 'r' | 'jump', on: boolean) => (e: React.PointerEvent) => {
    e.preventDefault()
    if (k === 'jump' && on && !input.current.jump) input.current.pressed = true
    input.current[k] = on
  }
  const btn = (k: 'l' | 'r' | 'jump', text: string, main = false) => (
    <button className={'cgame__btn' + (main ? ' is-main' : '')} disabled={mode !== 'play' && mode !== 'dying'} onPointerDown={hold(k, true)} onPointerUp={hold(k, false)} onPointerLeave={hold(k, false)} onPointerCancel={hold(k, false)} onContextMenu={(e) => e.preventDefault()} aria-label={text}>
      {text}
    </button>
  )

  return (
    <div className="game">
      <div className="cgame__stage">
        <canvas ref={cv} width={W} height={H} />
        {mode === 'intro' && (
          <div className="stage__overlay">
            <p className="strong" style={{ color: '#fff', margin: 0 }}>{character ? character.name : 'Le Père Noël'} part en tournée</p>
            <p className="stage__keys">◀ ▶ pour courir, « Sauter » (maintenu = plus haut). Au clavier : flèches et Espace. Rejoignez le traîneau en {TOITS_TIME} s avec au moins {TOITS_GIFTS_WIN} cadeaux sur {st.current.level.gifts.length}.</p>
            <button className="btn btn--grad" onClick={() => setMode('play')}>Commencer</button>
          </div>
        )}
      </div>
      <div className="cgame__pad">
        {btn('l', '◀')}
        {btn('r', '▶')}
        {btn('jump', 'Sauter', true)}
      </div>
    </div>
  )
}

function drawRunner(ctx: CanvasRenderingContext2D, p: { x: number; y: number; vx: number; face: number; ground: boolean; anim: number }, face: HTMLCanvasElement, dead: boolean) {
  const cx = p.x + PW / 2, foot = p.y + PH
  const swing = p.ground && Math.abs(p.vx) > 10 ? Math.sin(p.anim * 2.2) * 9 : p.ground ? 0 : 6
  ctx.fillStyle = '#130835'
  ctx.fillRect(cx - 11 + swing * 0.6, foot - 20, 9, 20); ctx.fillRect(cx + 2 - swing * 0.6, foot - 20, 9, 20)
  ctx.fillStyle = '#D62839'; ctx.beginPath(); ctx.roundRect(cx - 17, foot - 50, 34, 34, [14, 14, 8, 8]); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.fillRect(cx - 17, foot - 22, 34, 6); ctx.fillRect(cx - 3, foot - 48, 6, 30)
  ctx.fillStyle = '#130835'; ctx.fillRect(cx - 17, foot - 34, 34, 6)
  ctx.fillStyle = '#FFD166'; ctx.fillRect(cx - 5, foot - 35, 10, 8)
  ctx.strokeStyle = '#D62839'; ctx.lineWidth = 8; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(cx + p.face * 12, foot - 44); ctx.lineTo(cx + p.face * 22, foot - 34 - swing * 0.6); ctx.stroke()
  const hs = 44, hx = cx - hs / 2, hy = foot - 50 - hs + 8
  ctx.save()
  if (dead) { ctx.translate(cx, hy + hs / 2); ctx.rotate(0.5); ctx.translate(-cx, -(hy + hs / 2)) }
  ctx.drawImage(face, hx, hy, hs, hs)
  ctx.fillStyle = '#D62839'; ctx.beginPath(); ctx.moveTo(hx + 2, hy + 11); ctx.quadraticCurveTo(cx, hy - 20, hx + hs - 2, hy + 11); ctx.closePath(); ctx.fill()
  ctx.beginPath(); ctx.moveTo(cx - 2, hy - 7); ctx.quadraticCurveTo(cx - p.face * 22, hy - 16, cx - p.face * 27, hy + 6); ctx.lineTo(cx - p.face * 20, hy + 7); ctx.quadraticCurveTo(cx - p.face * 15, hy - 5, cx + 2, hy); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(hx - 1, hy + 6, hs + 2, 8, 4); ctx.fill()
  ctx.beginPath(); ctx.arc(cx - p.face * 25, hy + 7, 5, 0, 7); ctx.fill()
  ctx.restore()
}

function drawSnowman(ctx: CanvasRenderingContext2D, e: Snowman, t: number) {
  const cx = e.x + e.w / 2, foot = e.y + e.h
  if (!e.alive) {
    ctx.globalAlpha = Math.max(0, e.squash * 2)
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(cx, foot - 8, 26, 9, 0, 0, 7); ctx.fill()
    ctx.globalAlpha = 1
    return
  }
  const bob = Math.abs(Math.sin(t * 8 + e.x)) * 2, d = Math.sign(e.vx) || 1
  ctx.fillStyle = 'rgba(14,6,48,.25)'; ctx.beginPath(); ctx.ellipse(cx, foot, 20, 5, 0, 0, 7); ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.beginPath(); ctx.arc(cx, foot - 16, 17, 0, 7); ctx.fill()
  ctx.beginPath(); ctx.arc(cx, foot - 38 - bob, 13, 0, 7); ctx.fill()
  ctx.fillStyle = '#130835'; ctx.fillRect(cx - 12, foot - 54 - bob, 24, 4); ctx.fillRect(cx - 8, foot - 66 - bob, 16, 13)
  ctx.beginPath(); ctx.arc(cx - 4 + d * 3, foot - 41 - bob, 2, 0, 7); ctx.arc(cx + 4 + d * 3, foot - 41 - bob, 2, 0, 7); ctx.fill()
  ctx.strokeStyle = '#130835'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(cx - 8 + d * 3, foot - 46 - bob); ctx.lineTo(cx - 1 + d * 3, foot - 44 - bob); ctx.moveTo(cx + 8 + d * 3, foot - 46 - bob); ctx.lineTo(cx + 1 + d * 3, foot - 44 - bob); ctx.stroke()
  ctx.fillStyle = '#F28C28'; ctx.beginPath(); ctx.moveTo(cx + d * 3, foot - 38 - bob); ctx.lineTo(cx + d * 16, foot - 36 - bob); ctx.lineTo(cx + d * 3, foot - 34 - bob); ctx.fill()
  ctx.fillStyle = '#D23C78'; ctx.fillRect(cx - 12, foot - 28 - bob, 24, 5)
}

function drawLantern(ctx: CanvasRenderingContext2D, x: number, y: number, lit: boolean, t: number) {
  ctx.fillStyle = '#130835'; ctx.fillRect(x + 10, y - 96, 6, 96); ctx.fillRect(x + 2, y - 104, 22, 8)
  if (lit) {
    const g = ctx.createRadialGradient(x + 13, y - 118, 2, x + 13, y - 118, 60 + Math.sin(t * 6) * 4)
    g.addColorStop(0, 'rgba(255,217,138,.75)'); g.addColorStop(1, 'rgba(255,217,138,0)')
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + 13, y - 118, 64, 0, 7); ctx.fill()
  }
  ctx.fillStyle = lit ? '#FFD98A' : '#5A4F80'; ctx.beginPath(); ctx.roundRect(x, y - 134, 26, 30, 6); ctx.fill()
  ctx.strokeStyle = '#130835'; ctx.lineWidth = 3; ctx.strokeRect(x, y - 134, 26, 30)
}

function drawSleigh(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  for (let k = 0; k < 2; k++) {
    const rx = x + 190 + k * 80, ry = y, bob = Math.sin(t * 4 + k) * 2
    ctx.fillStyle = '#8B5A2B'; ctx.beginPath(); ctx.ellipse(rx, ry - 34 + bob, 28, 13, 0, 0, 7); ctx.fill()
    ctx.strokeStyle = '#8B5A2B'; ctx.lineWidth = 5; ctx.lineCap = 'round'
    for (const lx of [-18, -8, 10, 20]) { ctx.beginPath(); ctx.moveTo(rx + lx, ry - 26 + bob); ctx.lineTo(rx + lx, ry); ctx.stroke() }
    ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(rx + 20, ry - 40 + bob); ctx.lineTo(rx + 30, ry - 60 + bob); ctx.stroke()
    ctx.beginPath(); ctx.fillStyle = '#8B5A2B'; ctx.ellipse(rx + 36, ry - 62 + bob, 11, 7, 0.3, 0, 7); ctx.fill()
    ctx.lineWidth = 3; ctx.strokeStyle = '#5C3A17'
    ctx.beginPath(); ctx.moveTo(rx + 30, ry - 68 + bob); ctx.lineTo(rx + 24, ry - 84 + bob); ctx.moveTo(rx + 27, ry - 76 + bob); ctx.lineTo(rx + 18, ry - 80 + bob); ctx.moveTo(rx + 34, ry - 68 + bob); ctx.lineTo(rx + 38, ry - 86 + bob); ctx.stroke()
    if (k === 1) { ctx.fillStyle = '#FF3355'; ctx.beginPath(); ctx.arc(rx + 46, ry - 60 + bob, 5, 0, 7); ctx.fill() }
  }
  ctx.strokeStyle = '#FFD166'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 150, y - 40); ctx.lineTo(x + 175, y - 36); ctx.stroke()
  ctx.fillStyle = '#C8203A'; ctx.beginPath()
  ctx.moveTo(x + 10, y - 70); ctx.lineTo(x + 40, y - 70); ctx.quadraticCurveTo(x + 50, y - 34, x + 110, y - 34); ctx.lineTo(x + 150, y - 50); ctx.quadraticCurveTo(x + 160, y - 14, x + 120, y - 14); ctx.lineTo(x + 20, y - 14); ctx.quadraticCurveTo(x, y - 30, x + 10, y - 70); ctx.fill()
  ctx.strokeStyle = '#FFD166'; ctx.lineWidth = 4; ctx.stroke()
  ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x + 4, y - 4); ctx.lineTo(x + 150, y - 4); ctx.quadraticCurveTo(x + 172, y - 4, x + 168, y - 22); ctx.stroke()
  ctx.fillStyle = '#6D4AFF'; ctx.fillRect(x + 22, y - 92, 26, 24); ctx.fillStyle = '#04C46A'; ctx.fillRect(x + 50, y - 84, 22, 18)
  ctx.fillStyle = '#FFD166'; ctx.fillRect(x + 32, y - 92, 6, 24)
}
