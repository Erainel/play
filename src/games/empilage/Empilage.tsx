// Empilage de cadeaux : un paquet va et vient en haut de la pile, on le lâche au bon moment.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { GameProps } from '../types'
import { faceSprite, panel, useLoop } from '../canvas'
import { star } from '../decor'
import { BASE_W, BOX_H, STACK_W, boxX, place } from './logic'
import { EMPILAGE_WIN } from './def'
import '../common.css'

const W = STACK_W, H = 900, BASE_Y = 790
const FONT = '"Plus Jakarta Sans", system-ui, sans-serif'
const COLORS = ['#D23C78', '#6D4AFF', '#04C46A', '#4682B4', '#F28C28', '#896BE9']
const RIBBON = ['#FFD166', '#04F06A', '#FFD166', '#FFFFFF', '#250F6B', '#FFD166']
type Mode = 'intro' | 'play' | 'over'
interface Box { x: number; w: number; c: number; face: number }
interface Piece { x: number; y: number; w: number; c: number; vy: number; vx: number; a: number; va: number }

export default function Empilage({ characters, onFinish }: GameProps) {
  const faces = useMemo(() => characters.map((c) => faceSprite(c)), [characters])
  const cv = useRef<HTMLCanvasElement>(null)
  const finishRef = useRef(onFinish)
  finishRef.current = onFinish
  const st = useRef({
    mode: 'intro' as Mode, t: 0, stack: [{ x: W / 2, w: BASE_W, c: 0, face: -1 }] as Box[], spawnAt: 0, combo: 0,
    pieces: [] as Piece[], cam: 0, flash: null as null | { t: string; k: number }, curX: W / 2,
    flakes: Array.from({ length: 50 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2.4 + 0.8, s: Math.random() * 25 + 15 })),
  })
  const [mode, setModeState] = useState<Mode>('intro')
  const setMode = (m: Mode) => { st.current.mode = m; setModeState(m) }
  const level = () => st.current.stack.length - 1
  const curW = () => st.current.stack[st.current.stack.length - 1].w

  const start = () => { st.current.spawnAt = performance.now(); setMode('play') }

  /** Lâcher, horodaté à l'instant exact de l'appui. */
  const drop = (at: number) => {
    const s = st.current
    if (s.mode !== 'play') return
    const now = performance.now()
    const n = level(), w = curW(), top = s.stack[s.stack.length - 1]
    const x = boxX((Math.min(at, now) - s.spawnAt) / 1000, n, w)
    const y = BASE_Y - (n + 1) * BOX_H
    const c = (n + 1) % COLORS.length
    const p = place(x, w, top.x, top.w)
    if (!p) {
      s.pieces.push({ x, y, w, c, vy: 0, vx: (x > top.x ? 1 : -1) * 60, a: 0, va: x > top.x ? 2 : -2 })
      s.flash = { t: 'Raté !', k: 1.2 }
      setMode('over')
      window.setTimeout(() => finishRef.current({ value: n, won: n >= EMPILAGE_WIN }), 1800)
      return
    }
    s.combo = p.perfect ? s.combo + 1 : 0
    let nw = p.w
    if (s.combo >= 3) nw = Math.min(BASE_W, nw + 12)
    if (p.cut) s.pieces.push({ x: p.cut.x, y, w: p.cut.w, c, vy: 0, vx: (p.cut.x > p.x ? 1 : -1) * 40, a: 0, va: p.cut.x > p.x ? 1.6 : -1.6 })
    s.stack.push({ x: p.x, w: nw, c, face: faces.length ? n % faces.length : -1 })
    s.flash = p.perfect ? { t: s.combo >= 3 ? `Parfait ×${s.combo} : ça s'élargit !` : 'Parfait !', k: 0.9 } : null
    s.spawnAt = now
  }
  const dropRef = useRef(drop)
  dropRef.current = drop

  useEffect(() => {
    const down = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) dropRef.current(e.timeStamp) } }
    addEventListener('keydown', down)
    return () => removeEventListener('keydown', down)
  }, [])

  function update(dt: number) {
    const s = st.current
    s.t += dt
    for (const f of s.flakes) { f.y += f.s * dt; f.x += Math.sin(s.t + f.r * 3) * 6 * dt; if (f.y > H) { f.y = -4; f.x = Math.random() * W } }
    for (const p of s.pieces) { p.vy += 1600 * dt; p.y += p.vy * dt; p.x += p.vx * dt; p.a += p.va * dt }
    s.pieces = s.pieces.filter((p) => p.y - s.cam < H + 200)
    if (s.mode === 'play') s.curX = boxX((performance.now() - s.spawnAt) / 1000, level(), curW())
    // La caméra monte pour garder le haut de la pile vers le tiers supérieur.
    const topY = BASE_Y - (s.stack.length + 1) * BOX_H
    const target = Math.min(0, topY - 320)
    s.cam += (target - s.cam) * Math.min(1, dt * 5)
    if (s.flash && (s.flash.k -= dt) <= 0) s.flash = null
  }

  function draw() {
    const ctx = cv.current?.getContext('2d')
    if (!ctx) return
    const s = st.current
    // Le ciel s'assombrit et les étoiles apparaissent en montant.
    const hgt = Math.min(1, -s.cam / 2500)
    const g = ctx.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, hgt > 0.5 ? '#0A0420' : '#130835'); g.addColorStop(0.7, '#250F6B'); g.addColorStop(1, hgt > 0.3 ? '#331595' : '#451DC7')
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#fff'
    for (let i = 0; i < 70; i++) { const y = ((i * 131 - s.cam * 0.2) % H + H) % H; ctx.globalAlpha = 0.3 + 0.4 * Math.sin(s.t * 2 + i); ctx.fillRect((i * 263) % W, y, 3, 3) }
    ctx.globalAlpha = 1
    ctx.save(); ctx.translate(0, -s.cam)
    // Sol enneigé, sapins et traîneau qui sert de socle.
    if (s.cam > -400) {
      ctx.fillStyle = '#331595'
      for (const [x, h] of [[70, 170], [150, 120], [600, 190], [670, 130]] as const) { ctx.beginPath(); ctx.moveTo(x, BASE_Y + 70 - h); ctx.lineTo(x + 46, BASE_Y + 70); ctx.lineTo(x - 46, BASE_Y + 70); ctx.fill() }
      ctx.fillStyle = '#fff'; ctx.fillRect(0, BASE_Y + 66, W, H)
      sleigh(ctx, W / 2, BASE_Y + 70)
    }
    s.stack.forEach((b, i) => drawBox(ctx, b.x, BASE_Y - i * BOX_H, b.w, b.c, b.face >= 0 ? faces[b.face] : null, s.t))
    for (const p of s.pieces) {
      ctx.save(); ctx.translate(p.x, p.y - BOX_H / 2); ctx.rotate(p.a); ctx.translate(-p.x, -(p.y - BOX_H / 2))
      drawBox(ctx, p.x, p.y, p.w, p.c, null, s.t); ctx.restore()
    }
    if (s.mode === 'play') {
      const n = level()
      drawBox(ctx, s.curX, BASE_Y - (n + 1) * BOX_H, curW(), (n + 1) % COLORS.length, null, s.t)
      // Repère : où tomberait le paquet.
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.setLineDash([6, 8]); ctx.lineWidth = 2
      ctx.beginPath(); ctx.moveTo(s.curX, BASE_Y - (n + 1) * BOX_H + 4); ctx.lineTo(s.curX, BASE_Y - n * BOX_H - 4); ctx.stroke(); ctx.setLineDash([])
    }
    ctx.restore()
    ctx.globalAlpha = 0.7; ctx.fillStyle = '#fff'
    for (const f of s.flakes) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill() }
    ctx.globalAlpha = 1
    // Score.
    const n = level()
    ctx.fillStyle = 'rgba(19,8,53,.6)'; ctx.beginPath(); ctx.roundRect(20, 20, 300, 110, 18); ctx.fill()
    ctx.fillStyle = '#fff'; ctx.font = `800 52px ${FONT}`; ctx.fillText(`${n}`, 40, 86)
    const nw = ctx.measureText(`${n}`).width
    ctx.font = `700 24px ${FONT}`; ctx.fillText(n > 1 ? 'paquets' : 'paquet', 40 + nw + 12, 84)
    ctx.fillStyle = n >= EMPILAGE_WIN ? '#04F06A' : '#C9BBF5'; ctx.font = `600 22px ${FONT}`; ctx.fillText(n >= EMPILAGE_WIN ? 'Objectif atteint !' : `objectif ${EMPILAGE_WIN}`, 40, 116)
    if (s.flash) {
      ctx.font = `800 34px ${FONT}`; ctx.textAlign = 'center'
      const w = ctx.measureText(s.flash.t).width + 44
      ctx.globalAlpha = Math.min(1, s.flash.k * 3)
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 160, w, 60, 16); ctx.fill()
      ctx.fillStyle = '#250F6B'; ctx.fillText(s.flash.t, W / 2, 202); ctx.textAlign = 'left'; ctx.globalAlpha = 1
    }
    if (s.mode === 'over' && s.pieces.length === 0) panel(ctx, W, H, n >= EMPILAGE_WIN ? 'Objectif atteint !' : 'La pile est finie', [`${n} paquet${n > 1 ? 's' : ''} empilé${n > 1 ? 's' : ''}`])
  }

  useLoop((dt) => { update(dt); draw() })

  return (
    <div className="game">
      <div className="cgame__stage">
        <canvas ref={cv} width={W} height={H} onPointerDown={(e) => { e.preventDefault(); drop(e.timeStamp) }} />
        {mode === 'intro' && (
          <div className="stage__overlay">
            <p className="strong" style={{ color: '#fff', margin: 0 }}>Empilez les cadeaux sur le traîneau</p>
            <p className="stage__keys">Touchez l'écran (ou Espace) pour lâcher le paquet. Ce qui dépasse tombe. Trois poses parfaites d'affilée élargissent la pile. Objectif {EMPILAGE_WIN} paquets.</p>
            <button className="btn btn--grad" onClick={start}>Commencer</button>
          </div>
        )}
      </div>
      <div className="cgame__pad">
        <button className="cgame__btn is-main" disabled={mode !== 'play'} onPointerDown={(e) => { e.preventDefault(); drop(e.timeStamp) }}>
          {mode === 'over' ? 'Terminé' : 'Lâcher !'}
        </button>
      </div>
    </div>
  )
}

/** Paquet cadeau : (x, y) = milieu du bas de la boîte. */
function drawBox(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, c: number, face: HTMLCanvasElement | null, t: number) {
  const h = BOX_H, l = x - w / 2, top = y - h
  ctx.fillStyle = COLORS[c]; ctx.fillRect(l, top, w, h)
  ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(l, top, w, 8)
  ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(l, y - 6, w, 6)
  ctx.fillStyle = RIBBON[c]
  if (w > 26) ctx.fillRect(x - 6, top, 12, h)
  if (face && w >= 76) {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + Math.min(w / 2 - 22, 46), top + h / 2, 18, 0, 7); ctx.fill()
    ctx.drawImage(face, x + Math.min(w / 2 - 22, 46) - 17, top + h / 2 - 17, 34, 34)
  } else if (w > 40) {
    ctx.fillStyle = RIBBON[c]; star(ctx, x + Math.min(w / 2 - 16, 40), top + h / 2, 8 + Math.sin(t * 3 + x) * 1)
  }
}

function sleigh(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.strokeStyle = '#FFD166'; ctx.lineWidth = 8; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(x - 190, y - 4); ctx.lineTo(x + 170, y - 4); ctx.quadraticCurveTo(x + 214, y - 4, x + 210, y - 40); ctx.stroke()
  ctx.lineWidth = 6
  for (const dx of [-120, 0, 120]) { ctx.beginPath(); ctx.moveTo(x + dx, y - 4); ctx.lineTo(x + dx, y - 26); ctx.stroke() }
  ctx.fillStyle = '#D62839'; ctx.beginPath(); ctx.roundRect(x - 180, y - 40 - 30, 360, 36, 10); ctx.fill()
  ctx.fillStyle = '#FFD166'; ctx.fillRect(x - 180, y - 40 - 30, 360, 6)
}
