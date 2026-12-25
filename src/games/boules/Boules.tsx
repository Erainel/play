// Bataille de boules de neige, reprise du calendrier de l'avent, en format vertical pour le téléphone :
// le joueur est en bas, l'adversaire (un autre personnage) en haut.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { GameProps } from '../types'
import { rng } from '../../lib/random'
import { canvasPoint, clamp, faceSprite, panel, useLoop } from '../canvas'
import { BOULES_MY_HP, BOULES_OP_HP, boulesScore } from './def'
import '../common.css'

const W = 720, H = 1000, SKY = 150, MID = 590
const ME_Y = [MID + 70, H - 30] as const
const OP_Y = [SKY + 80, MID - 60] as const
const X = [50, W - 50] as const
const FONT = '"Plus Jakarta Sans", system-ui, sans-serif'
const TAUNTS = ['Raté !', 'Même pas mal !', 'Tu vises la lune ?', 'Trop lent !', 'Cible introuvable !', 'Essaie encore !', 'Tu dors ?', 'Échauffement terminé ?']
const OUCH = ['Aïe !', 'Bien vu…', 'Celle-là compte', 'Ça pique !', 'Pas dans le cou !', 'Revanche !']
/** Part des boules que l'adversaire tente d'esquiver. */
const DODGE = 0.6
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]

interface Ball { mine: boolean; x: number; y: number; sy: number; vx: number; vy: number; dist: number; life: number; dead?: boolean }
interface Fort { x: number; y: number; hp: number }

function newState() {
  return {
    mode: 'intro' as 'intro' | 'play' | 'win' | 'lose', t: 0, shake: 0, end: 0,
    me: { x: W / 2, y: H - 120, vx: 0, vy: 0, hp: BOULES_MY_HP, ammo: 4, reload: 0, cd: 0, hit: 0 },
    op: { x: W / 2, y: SKY + 200, hp: BOULES_OP_HP, cd: 1.2, hit: 0, tx: W / 2, ty: SKY + 200, think: 0, dodge: 0, burst: 0, bubble: null as null | { text: string; t: number } },
    balls: [] as Ball[],
    splats: [] as { x: number; y: number; t: number }[],
    forts: [{ x: 200, y: MID + 150, hp: 3 }, { x: 520, y: MID + 170, hp: 3 }, { x: 190, y: MID - 150, hp: 3 }, { x: 530, y: MID - 170, hp: 3 }] as Fort[],
    flakes: Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2.2 + 0.6, s: Math.random() * 30 + 20 })),
  }
}

export default function Boules({ seed, character, characters, onFinish }: GameProps) {
  const opponent = useMemo(() => {
    const others = characters.filter((c) => c.id !== character?.id)
    return others.length ? others[Math.floor(rng(seed ^ 0xb0b) () * others.length)] : null
  }, [seed, characters, character])
  const faces = useMemo(() => ({ me: faceSprite(character), op: faceSprite(opponent) }), [character, opponent])

  const cv = useRef<HTMLCanvasElement>(null)
  const st = useRef(newState())
  const keys = useRef(new Set<string>())
  const target = useRef<{ x: number; y: number } | null>(null)
  const firing = useRef(false)
  const finishRef = useRef(onFinish)
  finishRef.current = onFinish
  const [mode, setMode] = useState(st.current.mode)

  useEffect(() => {
    const MAP: Record<string, string> = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', KeyW: 'u', KeyZ: 'u', KeyS: 'd', KeyA: 'l', KeyQ: 'l', KeyD: 'r', Space: 'fire' }
    const down = (e: KeyboardEvent) => { const k = MAP[e.code]; if (k && st.current.mode === 'play') { keys.current.add(k); target.current = null; e.preventDefault() } }
    const up = (e: KeyboardEvent) => { const k = MAP[e.code]; if (k) keys.current.delete(k) }
    const blur = () => { keys.current.clear(); firing.current = false; target.current = null }
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    addEventListener('blur', blur)
    return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', blur) }
  }, [])

  const throwBall = (mine: boolean, x: number, y: number, tx: number, ty: number, speed: number) => {
    const dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy) || 1
    st.current.balls.push({ mine, x, y, sy: y, vx: (dx / d) * speed, vy: (dy / d) * speed, dist: Math.abs(dy) || 1, life: 3 })
  }
  const say = (text: string) => { st.current.op.bubble = { text, t: 1.6 } }

  function update(dt: number) {
    const s = st.current
    for (const f of s.flakes) { f.y += f.s * dt; f.x += Math.sin(s.t + f.r * 3) * 8 * dt; if (f.y > H) { f.y = -4; f.x = Math.random() * W } }
    s.splats = s.splats.filter((p) => (p.t -= dt) > 0)
    s.shake = Math.max(0, s.shake - dt)
    if (s.op.bubble && (s.op.bubble.t -= dt) <= 0) s.op.bubble = null
    if (s.mode !== 'play') return
    s.t += dt
    const { me, op } = s
    const sp = 300

    // Joueur : clavier, ou déplacement vers le doigt.
    let mx = (keys.current.has('r') ? 1 : 0) - (keys.current.has('l') ? 1 : 0)
    let my = (keys.current.has('d') ? 1 : 0) - (keys.current.has('u') ? 1 : 0)
    if (target.current) {
      const dx = target.current.x - me.x, dy = clamp(target.current.y, ME_Y[0], ME_Y[1]) - me.y, d = Math.hypot(dx, dy)
      if (d > 6) { mx = dx / d; my = dy / d } else { mx = 0; my = 0 }
    } else if (mx && my) { mx *= 0.7071; my *= 0.7071 }
    me.vx = mx * sp
    me.vy = my * sp
    me.x = clamp(me.x + me.vx * dt, X[0], X[1])
    me.y = clamp(me.y + me.vy * dt, ME_Y[0], ME_Y[1])
    me.cd -= dt
    me.hit -= dt
    if (me.ammo < 4) { me.reload += dt; if (me.reload >= 1) { me.ammo++; me.reload = 0 } }
    if ((keys.current.has('fire') || firing.current) && me.cd <= 0 && me.ammo > 0) {
      throwBall(true, me.x, me.y, me.x, me.y - 700, 760)
      me.ammo--
      me.cd = 0.26
      me.reload = 0
    }

    // Adversaire : esquive, se cache derrière un fort, anticipe, s'énerve.
    op.cd -= dt; op.hit -= dt; op.think -= dt; op.dodge -= dt
    const rage = 1 + (BOULES_OP_HP - op.hp) * 0.08
    const threats = s.balls.filter((b) => b.mine && !b.dead && b.y > op.y).map((b) => ({ b, t: (b.y - op.y) / -b.vy }))
      .filter((o) => o.t < 0.45 && Math.abs(o.b.x + o.b.vx * o.t - op.x) < 46)
    if (threats.length && op.dodge <= 0 && Math.random() > DODGE) {
      op.dodge = 0.5 // la voit trop tard : pas d'esquive pour cette boule
    } else if (threats.length && op.dodge <= 0) {
      const bx = threats[0].b.x, right = bx <= op.x, room = right ? X[1] - op.x : op.x - X[0]
      const dir = (room > 90 ? (right ? 1 : -1) : right ? -1 : 1) * (Math.random() < 0.88 ? 1 : -1)
      op.tx = clamp(op.x + dir * 120, X[0], X[1]); op.ty = op.y; op.dodge = 0.45 / rage; op.think = 0.35
    } else if (op.think <= 0) {
      const fort = s.forts.filter((f) => f.y < MID && f.hp > 0)[Math.floor(Math.random() * 2)]
      if (fort && Math.random() < 0.25) { op.tx = fort.x; op.ty = fort.y - 70 }
      else { op.tx = clamp(me.x + (Math.random() - 0.5) * 300, X[0], X[1]); op.ty = OP_Y[0] + Math.random() * (OP_Y[1] - OP_Y[0]) }
      op.think = 0.45 + Math.random() * 0.5
    }
    const osp = 260 * rage
    op.x = clamp(op.x + clamp(op.tx - op.x, -osp * 1.15 * dt, osp * 1.15 * dt), X[0], X[1])
    op.y = clamp(op.y + clamp(op.ty - op.y, -osp * dt, osp * dt), OP_Y[0], OP_Y[1])
    if (op.cd <= 0) {
      const speed = 560 + 60 * rage, tt = Math.abs(me.y - op.y) / speed
      const err = (Math.random() - 0.5) * 90
      throwBall(false, op.x, op.y, me.x + me.vx * tt * 0.9 + err, me.y + me.vy * tt * 0.9, speed)
      if (op.burst > 0) { op.burst--; op.cd = 0.16 }
      else { op.cd = (1.05 + Math.random() * 0.45) / rage; if (op.hp <= 1 && Math.random() < 0.3) op.burst = 1 }
      if (Math.random() < 0.12) say(pick(TAUNTS))
    }

    // Boules : forts, puis cibles.
    for (const b of s.balls) {
      const py = b.y
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt
      if (b.dead) continue
      const crossed = (y: number) => (py - y) * (b.y - y) <= 0
      const fort = s.forts.find((f) => f.hp > 0 && (f.y < MID) === b.mine && crossed(f.y) && Math.abs(b.x - f.x) < 46)
      if (fort) { fort.hp--; b.dead = true; s.splats.push({ x: b.x, y: fort.y - 40, t: 0.5 }); continue }
      const tgt = b.mine ? op : me
      if (tgt.hit <= 0 && Math.abs(b.x - tgt.x) < 28 && crossed(tgt.y)) {
        b.dead = true; tgt.hp--; tgt.hit = 0.45; s.splats.push({ x: b.x, y: tgt.y - 60, t: 0.5 })
        if (tgt === me) { s.shake = 0.3; if (Math.random() < 0.5) say(pick(TAUNTS)) }
        else if (Math.random() < 0.6) say(pick(OUCH))
      }
    }
    s.balls = s.balls.filter((b) => !b.dead && b.life > 0 && b.x > -20 && b.x < W + 20 && b.y > SKY - 80 && b.y < H + 40)

    if (op.hp <= 0 || me.hp <= 0) {
      const won = op.hp <= 0
      s.mode = won ? 'win' : 'lose'
      s.end = s.t
      setMode(s.mode)
      const value = boulesScore(won, me.hp, Math.max(0, op.hp), s.t)
      window.setTimeout(() => finishRef.current({ value, won }), 2200)
    }
  }

  function draw() {
    const ctx = cv.current?.getContext('2d')
    if (!ctx) return
    const s = st.current
    ctx.save()
    if (s.shake > 0) ctx.translate((Math.random() - 0.5) * 14 * s.shake, (Math.random() - 0.5) * 14 * s.shake)
    // Ciel, lune, sapins, neige.
    const g = ctx.createLinearGradient(0, 0, 0, SKY)
    g.addColorStop(0, '#130835'); g.addColorStop(1, '#451DC7')
    ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, SKY + 60)
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(590, 58, 26, 0, 7); ctx.fill()
    ctx.fillStyle = '#1a0b47'; ctx.beginPath(); ctx.arc(601, 52, 23, 0, 7); ctx.fill()
    for (let i = 0; i < 9; i++) {
      const x = i * 88 + 10, h = 70 + ((i * 37) % 50)
      ctx.fillStyle = i % 2 ? '#250F6B' : '#1C0B50'
      ctx.beginPath(); ctx.moveTo(x, SKY + 20 - h); ctx.lineTo(x + h * 0.34, SKY + 20); ctx.lineTo(x - h * 0.34, SKY + 20); ctx.fill()
    }
    const sn = ctx.createLinearGradient(0, SKY, 0, H)
    sn.addColorStop(0, '#E9E4FB'); sn.addColorStop(1, '#FFFFFF')
    ctx.fillStyle = sn; ctx.beginPath(); ctx.moveTo(-20, SKY + 30); ctx.quadraticCurveTo(W / 2, SKY - 10, W + 20, SKY + 30); ctx.lineTo(W + 20, H + 20); ctx.lineTo(-20, H + 20); ctx.fill()
    ctx.strokeStyle = '#C9BBF5'; ctx.lineWidth = 3; ctx.setLineDash([14, 12])
    ctx.beginPath(); ctx.moveTo(0, MID); ctx.lineTo(W, MID); ctx.stroke(); ctx.setLineDash([])

    const items: { y: number; d: () => void }[] = [
      ...s.forts.map((f) => ({ y: f.y, d: () => drawFort(ctx, f) })),
      { y: s.me.y, d: () => drawPlayer(ctx, s.me.x, s.me.y, faces.me, '#6D4AFF', '#04C46A', s.me.vx || s.me.vy ? s.t : 0, s.me.hit, -1) },
      { y: s.op.y, d: () => drawPlayer(ctx, s.op.x, s.op.y, faces.op, '#250F6B', '#D23C78', Math.abs(s.op.tx - s.op.x) + Math.abs(s.op.ty - s.op.y) > 4 ? s.t : 0, s.op.hit, 1) },
    ].sort((a, b) => a.y - b.y)
    items.forEach((i) => i.d())

    for (const b of s.balls) {
      const p = clamp(Math.abs(b.y - b.sy) / b.dist, 0, 1), z = 50 + Math.sin(p * Math.PI) * 16
      ctx.fillStyle = 'rgba(37,15,107,.18)'; ctx.beginPath(); ctx.ellipse(b.x, b.y, 8, 3, 0, 0, 7); ctx.fill()
      ctx.fillStyle = '#fff'; ctx.strokeStyle = b.mine ? '#04C46A' : '#896BE9'; ctx.lineWidth = 2.5
      ctx.beginPath(); ctx.arc(b.x, b.y - z, 9, 0, 7); ctx.fill(); ctx.stroke()
    }
    for (const p of s.splats) {
      ctx.fillStyle = `rgba(255,255,255,${p.t * 2})`
      for (let k = 0; k < 6; k++) { const a = k * 1.05; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * (1 - p.t) * 40, p.y + Math.sin(a) * (1 - p.t) * 30, 4, 0, 7); ctx.fill() }
    }
    if (s.op.bubble) {
      const t = s.op.bubble.text
      ctx.font = `700 24px ${FONT}`
      const w = ctx.measureText(t).width + 28, bx = clamp(s.op.x - w / 2, 10, W - w - 10), by = s.op.y - 190
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(bx, by, w, 42, 14); ctx.fill()
      ctx.beginPath(); ctx.moveTo(s.op.x - 8, by + 42); ctx.lineTo(s.op.x, by + 54); ctx.lineTo(s.op.x + 6, by + 42); ctx.fill()
      ctx.fillStyle = '#250F6B'; ctx.fillText(t, bx + 14, by + 29)
    }
    ctx.globalAlpha = 0.8; ctx.fillStyle = '#fff'
    for (const f of s.flakes) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill() }
    ctx.globalAlpha = 1
    // Tableau de bord.
    hearts(ctx, 24, 30, s.op.hp, BOULES_OP_HP, '#F49AC1')
    ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.font = `700 26px ${FONT}`
    ctx.fillText(`${s.t.toFixed(1)} s`, W - 24, 52); ctx.textAlign = 'left'
    hearts(ctx, 24, H - 58, s.me.hp, BOULES_MY_HP, '#04C46A')
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i < s.me.ammo ? '#fff' : 'rgba(69,29,199,.18)'; ctx.strokeStyle = '#896BE9'; ctx.lineWidth = 2
      ctx.beginPath(); ctx.arc(W - 40 - i * 30, H - 40, 10, 0, 7); ctx.fill(); ctx.stroke()
    }
    ctx.restore()
    if (s.mode === 'win') panel(ctx, W, H, 'Victoire !', [`Adversaire enseveli en ${s.end.toFixed(1)} s`, `${boulesScore(true, s.me.hp, 0, s.end)} points`])
    if (s.mode === 'lose') panel(ctx, W, H, 'Enseveli…', [`Il lui restait ${s.op.hp} vie${s.op.hp > 1 ? 's' : ''}`, `${boulesScore(false, 0, s.op.hp, s.end)} points`])
  }

  useLoop((dt) => { update(dt); draw() })

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (st.current.mode !== 'play' || !cv.current) return
    if (e.type === 'pointermove' && e.pointerType === 'mouse' && e.buttons === 0) return
    target.current = canvasPoint(cv.current, e)
  }
  const fire = (on: boolean) => (e: React.PointerEvent) => { e.preventDefault(); firing.current = on }

  return (
    <div className="game">
      <div className="cgame__stage">
        <canvas ref={cv} width={W} height={H} onPointerDown={point} onPointerMove={point} onPointerUp={() => (target.current = null)} onPointerCancel={() => (target.current = null)} />
        {mode === 'intro' && (
          <div className="stage__overlay">
            <p className="strong" style={{ color: '#fff', margin: 0 }}>
              {character ? character.name : 'Vous'} contre {opponent ? opponent.name : 'un adversaire mystère'}
            </p>
            <p className="stage__keys">Glissez le doigt sur la neige pour vous déplacer, maintenez « Lancer » pour tirer. Au clavier : flèches et Espace.</p>
            <button className="btn btn--grad" onClick={() => { st.current.mode = 'play'; setMode('play') }}>Commencer</button>
          </div>
        )}
      </div>
      <div className="cgame__pad">
        <button className="cgame__btn is-main" disabled={mode !== 'play'} onPointerDown={fire(true)} onPointerUp={fire(false)} onPointerLeave={fire(false)} onPointerCancel={fire(false)} onContextMenu={(e) => e.preventDefault()}>
          ❄ Lancer
        </button>
      </div>
    </div>
  )
}

function drawFort(ctx: CanvasRenderingContext2D, f: Fort) {
  if (f.hp <= 0) return
  const fh = 28 + f.hp * 10
  ctx.fillStyle = 'rgba(37,15,107,.12)'; ctx.beginPath(); ctx.ellipse(f.x, f.y + 4, 52, 11, 0, 0, 7); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#C9BBF5'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.roundRect(f.x - 42, f.y - fh, 84, fh, [18, 18, 6, 6]); ctx.fill(); ctx.stroke()
  ctx.strokeStyle = '#D8CEF8'; ctx.beginPath()
  for (let k = 1; k < f.hp + 1; k++) { ctx.moveTo(f.x - 38, f.y - k * 12); ctx.lineTo(f.x + 38, f.y - k * 12) }
  ctx.stroke()
}

/** Bonhomme vu de face avec la tête du personnage ; dir = -1 lance vers le haut, 1 vers le bas. */
function drawPlayer(ctx: CanvasRenderingContext2D, x: number, y: number, face: HTMLCanvasElement, coat: string, scarf: string, t: number, hit: number, dir: number) {
  const bob = Math.sin(t * 10) * 2
  ctx.fillStyle = 'rgba(37,15,107,.18)'; ctx.beginPath(); ctx.ellipse(x, y, 30, 9, 0, 0, 7); ctx.fill()
  ctx.save()
  if (hit > 0 && Math.floor(hit * 20) % 2) ctx.globalAlpha = 0.45
  ctx.fillStyle = '#130835'; ctx.fillRect(x - 14, y - 26, 11, 26); ctx.fillRect(x + 3, y - 26, 11, 26)
  ctx.fillStyle = coat; ctx.beginPath(); ctx.roundRect(x - 24, y - 70 + bob, 48, 48, 14); ctx.fill()
  ctx.strokeStyle = coat; ctx.lineWidth = 11; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(x + 18, y - 60 + bob); ctx.lineTo(x + 32, y - 60 + bob + dir * 14); ctx.stroke()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + 34, y - 60 + bob + dir * 16, 7, 0, 7); ctx.fill()
  ctx.fillStyle = scarf; ctx.fillRect(x - 24, y - 72 + bob, 48, 10); ctx.fillRect(x - 16, y - 72 + bob, 10, 24)
  const hs = 76, shakeX = hit > 0 ? Math.sin(hit * 60) * 4 : 0
  ctx.drawImage(face, x - hs / 2 + shakeX, y - 70 - hs + 10 + bob, hs, hs)
  if (hit > 0) {
    ctx.fillStyle = 'rgba(255,255,255,.9)'
    ctx.beginPath(); ctx.arc(x + 8, y - 100 + bob, 15, 0, 7); ctx.arc(x - 6, y - 94 + bob, 11, 0, 7); ctx.fill()
  }
  ctx.restore()
}

function hearts(ctx: CanvasRenderingContext2D, x: number, y: number, n: number, max: number, col: string) {
  for (let i = 0; i < max; i++) {
    const hx = x + i * 34, hy = y
    ctx.fillStyle = i < n ? col : 'rgba(150,140,190,.35)'
    ctx.beginPath(); ctx.moveTo(hx + 13, hy + 24)
    ctx.bezierCurveTo(hx - 8, hy + 8, hx + 3, hy - 5, hx + 13, hy + 5)
    ctx.bezierCurveTo(hx + 23, hy - 5, hx + 34, hy + 8, hx + 13, hy + 24); ctx.fill()
  }
}
