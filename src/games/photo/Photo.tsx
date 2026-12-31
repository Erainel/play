// Photo de groupe : déclencher quand le plus de personnages possible regardent l'objectif.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { GameProps } from '../types'
import { faceSprite, panel, useLoop } from '../canvas'
import { star } from '../decor'
import { PEOPLE, PHOTOS, PHOTO_TIME, makeTimeline, poseAt, readyCount, type Pose } from './logic'
import { PHOTO_WIN } from './def'
import '../common.css'

const W = 720, H = 900
const FONT = '"Plus Jakarta Sans", system-ui, sans-serif'
const COATS = ['#D23C78', '#6D4AFF', '#04C46A', '#4682B4', '#F28C28']
// Places : rangée du fond (3, debout sur le banc), rangée de devant (2).
const SPOTS = [
  { x: 150, y: 330, s: 136 }, { x: 360, y: 312, s: 136 }, { x: 570, y: 330, s: 136 },
  { x: 250, y: 520, s: 152 }, { x: 470, y: 520, s: 152 },
]
type Mode = 'intro' | 'aim' | 'review' | 'end'
interface Look { rot: number; sx: number; dx: number; dy: number; hat: number; sneeze: number; zzz: number }
const LOOK: Record<Pose, (side: number) => Look> = {
  ok: () => ({ rot: 0, sx: 1, dx: 0, dy: 0, hat: 0, sneeze: 0, zzz: 0 }),
  turn: (d) => ({ rot: 0.14 * d, sx: 0.5, dx: 34 * d, dy: 0, hat: 0, sneeze: 0, zzz: 0 }),
  tilt: (d) => ({ rot: 0.62 * d, sx: 1, dx: 12 * d, dy: 14, hat: 0, sneeze: 0, zzz: 1 }),
  sneeze: (d) => ({ rot: -0.2 * d, sx: 1, dx: 0, dy: 16, hat: 0, sneeze: 1, zzz: 0 }),
  hat: () => ({ rot: 0, sx: 1, dx: 0, dy: 0, hat: 1, sneeze: 0, zzz: 0 }),
}

export default function Photo({ characters, onFinish }: GameProps) {
  const faces = useMemo(() => {
    const pool = characters.length ? [...characters].sort(() => Math.random() - 0.5) : []
    return Array.from({ length: PEOPLE }, (_, i) => faceSprite(pool.length ? pool[i % pool.length] : null))
  }, [characters])
  const sides = useMemo(() => Array.from({ length: PEOPLE }, () => (Math.random() < 0.5 ? -1 : 1)), [])
  const cv = useRef<HTMLCanvasElement>(null)
  const finishRef = useRef(onFinish)
  finishRef.current = onFinish
  const st = useRef({
    mode: 'intro' as Mode, photo: 1, scores: [] as number[], t: 0, startAt: 0, shotT: 0, flash: 0, reviewUntil: 0,
    tls: [] as ReturnType<typeof makeTimeline>[], looks: Array.from({ length: PEOPLE }, () => LOOK.ok(1)),
    flakes: Array.from({ length: 40 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2.4 + 0.8, s: Math.random() * 25 + 15 })),
  })
  const [mode, setModeState] = useState<Mode>('intro')
  const setMode = (m: Mode) => { st.current.mode = m; setModeState(m) }

  const newPhoto = () => {
    const s = st.current
    s.tls = Array.from({ length: PEOPLE }, () => makeTimeline(Math.random))
    s.startAt = performance.now()
    setMode('aim')
  }

  /** Déclenchement, horodaté à l'instant exact de l'appui. */
  const shoot = (at: number) => {
    const s = st.current
    if (s.mode !== 'aim') return
    const now = performance.now()
    s.shotT = Math.min(PHOTO_TIME, Math.max(0, (Math.min(at, now) - s.startAt) / 1000))
    s.scores.push(readyCount(s.tls, s.shotT))
    s.looks = s.tls.map((tl, i) => LOOK[poseAt(tl, s.shotT)](sides[i]))
    s.flash = 1
    s.reviewUntil = now + 1500
    setMode('review')
  }
  const shootRef = useRef(shoot)
  shootRef.current = shoot

  useEffect(() => {
    const down = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) shootRef.current(e.timeStamp) } }
    addEventListener('keydown', down)
    return () => removeEventListener('keydown', down)
  }, [])

  function update(dt: number) {
    const s = st.current
    s.t += dt
    for (const f of s.flakes) { f.y += f.s * dt; f.x += Math.sin(s.t + f.r * 3) * 6 * dt; if (f.y > H) { f.y = -4; f.x = Math.random() * W } }
    s.flash = Math.max(0, s.flash - dt * 2.5)
    const now = performance.now()
    if (s.mode === 'aim') {
      const t = (now - s.startAt) / 1000
      if (t >= PHOTO_TIME) { shoot(s.startAt + PHOTO_TIME * 1000); return }
      // Les visages glissent vite (≈ 0,1 s) vers leur nouvelle pose.
      s.tls.forEach((tl, i) => {
        const target = LOOK[poseAt(tl, t)](sides[i]), cur = s.looks[i], k = Math.min(1, dt * 22)
        for (const key of Object.keys(cur) as (keyof Look)[]) cur[key] += (target[key] - cur[key]) * k
      })
    }
    if (s.mode === 'review' && now >= s.reviewUntil) {
      if (s.photo >= PHOTOS) {
        setMode('end')
        const total = s.scores.reduce((a, b) => a + b, 0)
        window.setTimeout(() => finishRef.current({ value: total, won: total >= PHOTO_WIN }), 2200)
      } else { s.photo++; newPhoto() }
    }
  }

  function draw() {
    const ctx = cv.current?.getContext('2d')
    if (!ctx) return
    const s = st.current
    // Décor : salon de Noël, sapin, guirlande, banc.
    const g = ctx.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, '#250F6B'); g.addColorStop(1, '#451DC7')
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = 'rgba(255,255,255,.05)'
    for (let x = 0; x < W; x += 60) ctx.fillRect(x, 0, 30, 640)
    tree(ctx, 640, 610, s.t)
    tree(ctx, 70, 610, s.t + 1)
    garland(ctx, s.t)
    ctx.fillStyle = '#E9E4FB'; ctx.fillRect(0, 640, W, H - 640)
    ctx.fillStyle = '#8B5A2B'; ctx.fillRect(60, 430, 600, 26); ctx.fillRect(80, 456, 18, 120); ctx.fillRect(622, 456, 18, 120)
    const showLooks = s.mode !== 'intro'
    for (let i = 0; i < PEOPLE; i++) drawPerson(ctx, i, faces[i], showLooks ? s.looks[i] : LOOK.ok(1), s.t)
    ctx.globalAlpha = 0.5; ctx.fillStyle = '#fff'
    for (const f of s.flakes) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill() }
    ctx.globalAlpha = 1
    // Viseur.
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 6; ctx.lineCap = 'round'
    for (const [x, y, dx, dy] of [[30, 130, 1, 1], [W - 30, 130, -1, 1], [30, H - 110, 1, -1], [W - 30, H - 110, -1, -1]] as const) {
      ctx.beginPath(); ctx.moveTo(x, y + dy * 50); ctx.lineTo(x, y); ctx.lineTo(x + dx * 50, y); ctx.stroke()
    }
    // Bandeau : photo, temps restant, total.
    ctx.fillStyle = 'rgba(19,8,53,.72)'; ctx.fillRect(0, 0, W, 104)
    ctx.fillStyle = '#fff'; ctx.font = `800 30px ${FONT}`; ctx.fillText(`Photo ${Math.min(s.photo, PHOTOS)} / ${PHOTOS}`, 28, 46)
    const total = s.scores.reduce((a, b) => a + b, 0)
    ctx.textAlign = 'right'; ctx.fillText(`${total} pts`, W - 28, 46)
    ctx.font = `600 20px ${FONT}`; ctx.fillStyle = '#C9BBF5'; ctx.fillText(`objectif ${PHOTO_WIN}`, W - 28, 76); ctx.textAlign = 'left'
    const left = s.mode === 'aim' ? Math.max(0, 1 - (performance.now() - s.startAt) / 1000 / PHOTO_TIME) : s.mode === 'intro' ? 1 : 0
    ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.roundRect(28, 66, 420, 14, 7); ctx.fill()
    ctx.fillStyle = left < 0.25 ? '#D23C78' : '#04F06A'; ctx.beginPath(); ctx.roundRect(28, 66, Math.max(14, 420 * left), 14, 7); ctx.fill()
    if (s.mode === 'review') {
      const n = s.scores[s.scores.length - 1]
      for (let i = 0; i < PEOPLE; i++) {
        const sp = SPOTS[i], ok = s.looks[i].sx > 0.9 && s.looks[i].hat < 0.5 && s.looks[i].sneeze < 0.5 && Math.abs(s.looks[i].rot) < 0.3
        ctx.fillStyle = ok ? '#04C46A' : '#D62839'; ctx.beginPath(); ctx.arc(sp.x + sp.s * 0.42, sp.y - sp.s * 0.42, 22, 0, 7); ctx.fill()
        ctx.fillStyle = '#fff'; ctx.font = `800 26px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(ok ? '✓' : '✗', sp.x + sp.s * 0.42, sp.y - sp.s * 0.42 + 9)
      }
      const txt = n === PEOPLE ? 'Photo parfaite ! 5 / 5' : `${n} / ${PEOPLE} regardent l'objectif`
      ctx.font = `800 32px ${FONT}`
      const w = ctx.measureText(txt).width + 48
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, H - 92, w, 60, 16); ctx.fill()
      ctx.fillStyle = '#250F6B'; ctx.fillText(txt, W / 2, H - 50); ctx.textAlign = 'left'
    }
    if (s.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${s.flash})`; ctx.fillRect(0, 0, W, H) }
    if (s.mode === 'end') panel(ctx, W, H, total >= PHOTO_WIN ? 'Superbes photos !' : 'Séance terminée', [`${total} visages réussis sur ${PEOPLE * PHOTOS}`, s.scores.map((n) => `${n}/5`).join(' · ')])
  }

  useLoop((dt) => { update(dt); draw() })

  return (
    <div className="game">
      <div className="cgame__stage">
        <canvas ref={cv} width={W} height={H} onPointerDown={(e) => { e.preventDefault(); shoot(e.timeStamp) }} />
        {mode === 'intro' && (
          <div className="stage__overlay">
            <p className="strong" style={{ color: '#fff', margin: 0 }}>Souriez, c'est pour la photo !</p>
            <p className="stage__keys">Touchez l'écran (ou Espace) au moment où le plus de monde regarde l'objectif : pas tourné, pas endormi, pas en train d'éternuer, bonnet bien en place. {PHOTOS} photos, {PHOTO_TIME} s chacune. Objectif {PHOTO_WIN} visages sur {PEOPLE * PHOTOS}.</p>
            <button className="btn btn--grad" onClick={newPhoto}>Commencer</button>
          </div>
        )}
      </div>
      <div className="cgame__pad">
        <button className="cgame__btn is-main" disabled={mode !== 'aim'} onPointerDown={(e) => { e.preventDefault(); shoot(e.timeStamp) }}>
          {mode === 'end' ? 'Terminé' : '📸 Photo !'}
        </button>
      </div>
    </div>
  )
}

function drawPerson(ctx: CanvasRenderingContext2D, i: number, face: HTMLCanvasElement, l: Look, t: number) {
  const { x, y, s } = SPOTS[i]
  // Corps : manteau et écharpe.
  ctx.fillStyle = COATS[i]; ctx.beginPath(); ctx.roundRect(x - s * 0.42, y + s * 0.38, s * 0.84, s * 0.9, [s * 0.3, s * 0.3, 10, 10]); ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(x - s * 0.3, y + s * 0.4, s * 0.6, s * 0.12)
  ctx.save()
  ctx.translate(x + l.dx, y + l.dy + Math.sin(t * 2 + i) * 2)
  ctx.rotate(l.rot)
  ctx.scale(l.sx, 1)
  ctx.drawImage(face, -s / 2, -s / 2, s, s)
  // Bonnet : sur la tête, ou descendu sur les yeux.
  const hy = -s * 0.46 + l.hat * s * 0.42
  ctx.fillStyle = '#D62839'
  ctx.beginPath(); ctx.moveTo(-s * 0.36, hy + s * 0.12); ctx.quadraticCurveTo(0, hy - s * 0.42, s * 0.42, hy - s * 0.08); ctx.lineTo(s * 0.36, hy + s * 0.12); ctx.closePath(); ctx.fill()
  if (l.hat > 0.3) { ctx.fillRect(-s * 0.38, hy + s * 0.05, s * 0.76, s * 0.14) }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-s * 0.4, hy + s * 0.08, s * 0.8, s * 0.13, s * 0.06); ctx.fill()
  ctx.beginPath(); ctx.arc(s * 0.44, hy - s * 0.08, s * 0.08, 0, 7); ctx.fill()
  ctx.restore()
  if (l.sneeze > 0.5) {
    ctx.fillStyle = 'rgba(255,255,255,.95)'
    for (const [dx, dy, r] of [[-s * 0.12, s * 0.12, s * 0.22], [s * 0.14, s * 0.18, s * 0.2], [0, s * 0.32, s * 0.18]] as const) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 7); ctx.fill() }
    ctx.fillStyle = '#250F6B'; ctx.font = `800 ${Math.round(s * 0.15)}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('Atchoum !', x, y + s * 0.26); ctx.textAlign = 'left'
  }
  if (l.zzz > 0.5) {
    ctx.fillStyle = '#fff'; ctx.font = `800 ${Math.round(s * 0.2)}px ${FONT}`
    ctx.fillText('z', x + s * 0.4, y - s * 0.3); ctx.font = `800 ${Math.round(s * 0.28)}px ${FONT}`; ctx.fillText('Z', x + s * 0.5, y - s * 0.48)
  }
}

function tree(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  ctx.fillStyle = '#5A3A1A'; ctx.fillRect(x - 10, y - 30, 20, 30)
  for (let k = 0; k < 3; k++) {
    const top = y - 300 + k * 80, w = 70 + k * 30
    ctx.fillStyle = k % 2 ? '#027835' : '#04602C'
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + w, top + 130); ctx.lineTo(x - w, top + 130); ctx.fill()
  }
  const cols = ['#FFD166', '#F49AC1', '#04F06A', '#4682B4']
  for (let k = 0; k < 12; k++) { ctx.fillStyle = cols[(k + Math.floor(t * 2)) % 4]; ctx.beginPath(); ctx.arc(x + Math.sin(k * 2.3) * (14 + k * 6), y - 250 + k * 18, 5, 0, 7); ctx.fill() }
  ctx.fillStyle = '#FFD166'; star(ctx, x, y - 304, 18)
}

function garland(ctx: CanvasRenderingContext2D, t: number) {
  ctx.strokeStyle = '#04602C'; ctx.lineWidth = 6
  ctx.beginPath(); ctx.moveTo(0, 130)
  for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 130 + Math.sin((x / W) * Math.PI * 3) ** 2 * 40)
  ctx.stroke()
  const cols = ['#FFD166', '#D23C78', '#04F06A', '#6D4AFF']
  for (let k = 0; k < 18; k++) {
    const x = 20 + k * 40, y = 130 + Math.sin((x / W) * Math.PI * 3) ** 2 * 40
    ctx.fillStyle = cols[(k + Math.floor(t * 3)) % 4]; ctx.beginPath(); ctx.arc(x, y + 8, 6, 0, 7); ctx.fill()
  }
}
