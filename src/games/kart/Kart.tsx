// Kart des neiges : course en 3D sur circuit enneigé contre des rivaux qui ont la tête des personnages.
// Jeu original de course de kart : pas d'objets à lancer, seulement des chocolats chauds (accélération),
// du verglas et des bonshommes de neige.
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import type { GameProps } from '../types'
import type { Character } from '../../lib/data'
import { hueOf } from '../../components/Avatar'
import { faceSprite } from '../canvas'
import { rng } from '../../lib/random'
import { HALF, N, NM, P, TG, WALL, angDiff, at, lateral, nearestIdx } from './track'
import { buildScene, makeKart, mat } from './scene'
import { KART_LAPS, KART_PODIUM, KART_RACERS, formatKartTime } from './def'
import '../common.css'
import './kart.css'

const VMAX = 64, VACC = 34, BRAKE = 60, DRAG = 10, TURN = 1.75
const FILLERS = ['Lutin', 'Flocon', 'Grelot', 'Givre', 'Bûche']
const FILL_COLORS = ['#04C46A', '#4682B4', '#F28C28', '#8F00FF', '#C9BBF5']

interface Racer {
  name: string; color: string; player: boolean; face: HTMLCanvasElement
  x: number; z: number; hd: number; sp: number; idx: number; lap: number; half: boolean; prevF?: number; prog: number
  boost: number; spin: number; ice: number; offroad: boolean; finished: boolean; time: number
  skill: number; lane: number; laneT: number; rubber: number
  mesh: ReturnType<typeof makeKart>
}
interface Result { name: string; time: number; player: boolean; color: string }

const colorOf = (c: Character) => `hsl(${hueOf(c)} 75% 55%)`

export default function Kart({ seed, character, characters, onFinish }: GameProps) {
  const cv = useRef<HTMLCanvasElement>(null)
  const hud = useRef<HTMLDivElement>(null)
  const input = useRef({ l: false, r: false, brake: false })
  const startRef = useRef<() => void>(() => {})
  const finishRef = useRef(onFinish)
  finishRef.current = onFinish
  const [phase, setPhase] = useState<'intro' | 'race' | 'end'>('intro')
  const [results, setResults] = useState<Result[] | null>(null)

  // Pilotes : le joueur, puis les autres personnages débloqués, complétés par des lutins.
  const lineup = useMemo(() => {
    const others = characters.filter((c) => c.id !== character?.id).slice(0, KART_RACERS - 1)
    const list: { name: string; color: string; ch: Character | null; player: boolean }[] = [
      { name: character?.name ?? 'Vous', color: '#D62839', ch: character, player: true },
      ...others.map((c) => ({ name: c.name, color: colorOf(c), ch: c, player: false })),
    ]
    for (let i = 0; list.length < KART_RACERS; i++) list.push({ name: FILLERS[i], color: FILL_COLORS[i], ch: null, player: false })
    return list
  }, [characters, character])

  useEffect(() => {
    const canvas = cv.current!
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(66, 1, 0.5, 1600)
    const resize = () => {
      const r = canvas.getBoundingClientRect()
      renderer.setSize(r.width, r.height, false)
      camera.aspect = r.width / Math.max(1, r.height)
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    resize()
    const rnd = rng(seed ^ 0x6a27)
    buildScene(scene, rnd)

    // Chocolats chauds, verglas et bonshommes de neige : placés de la même façon pour tout le monde ce jour-là.
    const cocoas: { x: number; z: number; m: THREE.Group; t: number }[] = []
    const cup = () => {
      const g = new THREE.Group()
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.9, 1.8, 14), mat(0xffffff, { emissive: 0x6d4aff, emissiveIntensity: 0.25 })))
      const top = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.1, 14), mat(0x6b3a1e)); top.position.y = 0.86; g.add(top)
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.15, 6, 12), mat(0xffffff)); handle.position.x = 1.15; g.add(handle)
      return g
    }
    for (const f of [0.12, 0.38, 0.57, 0.8]) for (const lat of [-8, 0, 8]) {
      const i = Math.floor(f * N), p = at(i, lat + (rnd() - 0.5) * 3), m = cup()
      m.position.set(p.x, 2, p.z); scene.add(m); cocoas.push({ x: p.x, z: p.z, m, t: 0 })
    }
    const ices: { x: number; z: number; r: number }[] = []
    for (const f of [0.22, 0.47, 0.69, 0.9]) {
      const i = Math.floor(f * N), p = at(i, (rnd() - 0.5) * 16), r = 4 + rnd() * 2
      const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 24), mat(0xbfe6ff, { transparent: true, opacity: 0.75, emissive: 0x2a66ff, emissiveIntensity: 0.15 }))
      disc.rotation.x = -Math.PI / 2; disc.position.set(p.x, 0.1, p.z); scene.add(disc); ices.push({ x: p.x, z: p.z, r })
    }
    const snowmen: { x: number; z: number }[] = []
    for (const f of [0.17, 0.3, 0.52, 0.64, 0.75, 0.86]) {
      const i = Math.floor(f * N), side = rnd() < 0.5 ? -1 : 1, p = at(i, side * (6 + rnd() * 7))
      const g = new THREE.Group()
      const b1 = new THREE.Mesh(new THREE.SphereGeometry(1.8, 14, 10), mat(0xffffff)); b1.position.y = 1.6; g.add(b1)
      const b2 = new THREE.Mesh(new THREE.SphereGeometry(1.2, 14, 10), mat(0xffffff)); b2.position.y = 3.9; g.add(b2)
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1, 8), mat(0xf28c28)); nose.rotation.x = Math.PI / 2; nose.position.set(0, 3.9, 1.3); g.add(nose)
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1, 12), mat(0x130835)); hat.position.y = 5.3; g.add(hat)
      g.position.set(p.x, 0, p.z); g.rotation.y = Math.atan2(-TG[i].x, -TG[i].z); scene.add(g); snowmen.push({ x: p.x, z: p.z })
    }

    // Grille de départ : le joueur part en avant-dernière position.
    const order = [...lineup.slice(1, 5), lineup[0], ...lineup.slice(5)]
    const racers: Racer[] = order.map((d, slot) => {
      const row = Math.floor(slot / 2), side = slot % 2 ? 1 : -1, idx = (N - 10 - row * 14 + N) % N
      const p = at(idx, side * 6)
      const face = faceSprite(d.ch, () => { mesh.tex.needsUpdate = true })
      const mesh = makeKart(d.color, face)
      scene.add(mesh.g)
      return {
        name: d.name, color: d.color, player: d.player, face, x: p.x, z: p.z, hd: Math.atan2(TG[idx].x, TG[idx].z), sp: 0, idx, lap: -1, half: false, prog: 0,
        boost: 0, spin: 0, ice: 0, offroad: false, finished: false, time: 0, skill: 0.88 + rnd() * 0.08, lane: (rnd() - 0.5) * 12, laneT: 0, rubber: 1, mesh,
      }
    })
    const me = racers.find((r) => r.player)!

    // Neige qui tombe autour de la caméra.
    const SNOW = 1200, snowPos = new Float32Array(SNOW * 3)
    for (let i = 0; i < SNOW; i++) { snowPos[i * 3] = (Math.random() - 0.5) * 300; snowPos[i * 3 + 1] = Math.random() * 120; snowPos[i * 3 + 2] = (Math.random() - 0.5) * 300 }
    const snowGeo = new THREE.BufferGeometry()
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3))
    const snowPts = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.7, transparent: true, opacity: 0.85 }))
    scene.add(snowPts)

    let state: 'intro' | 'count' | 'race' | 'finishing' | 'end' = 'intro', countT = 0, raceT = 0, msg = '', msgT = 0
    const finishOrder: Racer[] = []
    const camPos = new THREE.Vector3(), camLook = new THREE.Vector3()
    const say = (t: string, d = 1.4) => { msg = t; msgT = d }
    startRef.current = () => { state = 'count'; countT = 3.99; setPhase('race') }

    const aiSteer = (k: Racer, dt: number) => {
      k.laneT -= dt
      if (k.laneT <= 0) { k.lane = (Math.random() - 0.5) * 14; k.laneT = 2 + Math.random() * 3 }
      const q = at(k.idx + 24, k.lane)
      return Math.max(-1, Math.min(1, -angDiff(Math.atan2(q.x - k.x, q.z - k.z), k.hd) * 2.4))
    }
    const hit = (k: Racer, dur: number, why: string) => {
      if (k.spin > 0 || k.finished) return
      k.spin = dur; k.sp *= 0.3; k.boost = 0
      if (k.player) say(why)
    }
    const endRace = () => {
      state = 'finishing'
      window.setTimeout(() => {
        const rest = racers.filter((k) => !k.finished).sort((a, b) => b.prog - a.prog)
        rest.forEach((k, i) => { k.finished = true; k.time = raceT + (KART_LAPS - k.prog) * 40 + i * 0.5; finishOrder.push(k) })
        const rank = finishOrder.indexOf(me) + 1
        state = 'end'
        setResults(finishOrder.map((k) => ({ name: k.name, time: k.time, player: k.player, color: k.color })))
        setPhase('end')
        window.setTimeout(() => finishRef.current({ value: Math.round(me.time * 1000), won: rank <= KART_PODIUM }), 3200)
      }, 1800)
    }
    const onLap = (k: Racer) => {
      if (k.lap >= KART_LAPS && !k.finished) {
        k.finished = true; k.time = raceT; finishOrder.push(k)
        if (k.player) endRace()
      } else if (k.player && k.lap >= 1 && k.lap < KART_LAPS) say('Dernier tour !', 1.6)
    }

    function updateKart(k: Racer, dt: number, thr: number, steer: number) {
      if (k.spin > 0) { k.spin -= dt; k.mesh.body.rotation.y += dt * 14; k.sp *= Math.pow(0.2, dt) }
      else {
        k.mesh.body.rotation.y *= Math.pow(0.001, dt)
        let max = (k.boost > 0 ? VMAX * 1.4 : VMAX) * (k.player ? 1 : k.skill * k.rubber)
        if (k.offroad && k.boost <= 0) max *= 0.55
        if (thr > 0) k.sp += VACC * thr * (1 - Math.max(0, k.sp) / max) * dt * (k.boost > 0 ? 2.2 : 1)
        else if (thr < 0) k.sp -= (k.sp > 0 ? BRAKE : VACC * 0.5) * dt
        else k.sp -= Math.sign(k.sp) * Math.min(Math.abs(k.sp), DRAG * dt)
        if (k.sp > max) k.sp -= Math.min(k.sp - max, (k.offroad ? 55 : 30) * dt)
        k.sp = Math.max(-18, k.sp)
        const grip = k.ice > 0 ? 0.35 : 1
        k.hd -= steer * TURN * grip * Math.min(1, Math.abs(k.sp) / 16) * Math.sign(k.sp || 1) * dt
      }
      k.boost = Math.max(0, k.boost - dt)
      k.ice = Math.max(0, k.ice - dt)
      k.x += Math.sin(k.hd) * k.sp * dt
      k.z += Math.cos(k.hd) * k.sp * dt
      // Talus de neige.
      k.idx = nearestIdx(k.x, k.z, k.idx)
      const off = lateral(k.x, k.z, k.idx), lim = WALL - 1.8, n = NM[k.idx]
      k.offroad = Math.abs(off) > HALF + 1.2
      if (Math.abs(off) > lim) {
        k.x -= n.x * (off - Math.sign(off) * lim); k.z -= n.z * (off - Math.sign(off) * lim)
        if (k.sp > 30) k.sp *= 0.72
        k.hd += angDiff(Math.atan2(TG[k.idx].x, TG[k.idx].z), k.hd) * Math.min(1, dt * 4)
      }
      // Tours : il faut passer par la moitié du circuit pour qu'un tour compte.
      const f = k.idx / N
      if (f > 0.45 && f < 0.55) k.half = true
      if (k.prevF !== undefined) {
        if (k.prevF > 0.9 && f < 0.1 && (k.half || k.lap < 0)) { k.lap++; k.half = false; onLap(k) }
        else if (k.prevF < 0.1 && f > 0.9 && k.lap >= 0) { k.lap--; k.half = true }
      }
      k.prevF = f
      k.prog = k.lap + f
      // Chocolats, verglas, bonshommes.
      for (const c of cocoas) if (c.t <= 0 && (k.x - c.x) ** 2 + (k.z - c.z) ** 2 < 9) { c.t = 3; c.m.visible = false; k.boost = 1.4; if (k.player) say('Chocolat chaud !', 1) }
      for (const s of ices) if (k.ice <= 0 && (k.x - s.x) ** 2 + (k.z - s.z) ** 2 < s.r * s.r) { k.ice = 0.9; if (k.player) say('Verglas !', 1) }
      for (const s of snowmen) if ((k.x - s.x) ** 2 + (k.z - s.z) ** 2 < 9) hit(k, 0.9, 'Bonhomme de neige !')
      k.mesh.g.position.set(k.x, 0, k.z)
      k.mesh.g.rotation.y = k.hd
      for (const w of k.mesh.wheels) w.rotation.x += k.sp * dt * 0.9
    }

    function separate() {
      for (let i = 0; i < racers.length; i++) for (let j = i + 1; j < racers.length; j++) {
        const a = racers[i], b = racers[j], dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz
        if (d2 < 12 && d2 > 0.001) { const d = Math.sqrt(d2), push = (3.46 - d) / 2, nx = dx / d, nz = dz / d; a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push }
      }
    }

    const rankOf = (k: Racer) => [...racers].sort((a, b) => (Number(b.finished) - Number(a.finished)) || (a.finished && b.finished ? a.time - b.time : b.prog - a.prog)).indexOf(k) + 1

    function update(dt: number) {
      if (state === 'count') {
        countT -= dt
        msg = countT > 1 ? String(Math.ceil(countT - 1)) : 'Partez !'; msgT = 0.5
        if (countT <= 0) { state = 'race'; say('Partez !', 0.8) }
      }
      const racing = state === 'race' || state === 'finishing'
      if (racing) raceT += dt
      for (const k of racers) if (!k.player) { const gap = k.prog - me.prog; k.rubber = gap > 0.12 ? 0.93 : gap < -0.15 ? 1.07 : 1 }
      for (const k of racers) {
        let thr = 0, steer = 0
        if (racing) {
          if (k.player && !k.finished) { const inp = input.current; thr = inp.brake ? -1 : 1; steer = (inp.r ? 1 : 0) - (inp.l ? 1 : 0) }
          else { thr = k.finished ? 0.6 : 1; steer = aiSteer(k, dt) }
        }
        updateKart(k, dt, thr, steer)
      }
      separate()
      for (const c of cocoas) { if (c.t > 0) { c.t -= dt; c.m.visible = c.t <= 0 } c.m.rotation.y += dt * 2 }
      const sp = snowGeo.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < SNOW; i++) { let y = sp.array[i * 3 + 1] - dt * 9; if (y < 0) y += 120; (sp.array as Float32Array)[i * 3 + 1] = y }
      sp.needsUpdate = true
      snowPts.position.set(camera.position.x, 0, camera.position.z)
      // Caméra derrière le joueur ; tour du circuit avant le départ.
      if (state === 'intro') {
        const t = (performance.now() / 9000) % 1, p = P[Math.floor(t * N)]
        camera.position.set(p.x + 60, 40, p.z + 60); camera.lookAt(p.x, 0, p.z)
      } else {
        const fx = Math.sin(me.hd), fz = Math.cos(me.hd)
        camPos.lerp(new THREE.Vector3(me.x - fx * 17, 10, me.z - fz * 17), Math.min(1, dt * 5))
        camLook.lerp(new THREE.Vector3(me.x + fx * 16, 3.2, me.z + fz * 16), Math.min(1, dt * 8))
        camera.position.copy(camPos); camera.lookAt(camLook)
        camera.fov += ((me.boost > 0 ? 76 : 66) - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix()
      }
      if (msgT > 0 && (msgT -= dt) <= 0) msg = ''
      // Tableau de bord (DOM, mis à jour directement pour ne pas re-rendre React à chaque image).
      const h = hud.current
      if (h) {
        const rank = state === 'end' ? finishOrder.indexOf(me) + 1 : rankOf(me)
        ;(h.querySelector('[data-pos]') as HTMLElement).textContent = `${rank}${rank === 1 ? 'er' : 'e'} / ${racers.length}`
        ;(h.querySelector('[data-lap]') as HTMLElement).textContent = `Tour ${Math.min(KART_LAPS, Math.max(1, me.lap + 1))} / ${KART_LAPS}`
        ;(h.querySelector('[data-time]') as HTMLElement).textContent = formatKartTime(raceT * 1000)
        ;(h.querySelector('[data-msg]') as HTMLElement).textContent = msg
        ;(h.querySelector('[data-speed]') as HTMLElement).style.width = `${Math.min(100, (Math.abs(me.sp) / (VMAX * 1.4)) * 100)}%`
      }
    }

    let raf = 0, last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      update(dt)
      renderer.render(scene, camera)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    const K: Record<string, 'l' | 'r' | 'brake'> = { ArrowLeft: 'l', KeyA: 'l', KeyQ: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'brake', KeyS: 'brake', Space: 'brake' }
    const down = (e: KeyboardEvent) => { const k = K[e.code]; if (k) { input.current[k] = true; e.preventDefault() } }
    const up = (e: KeyboardEvent) => { const k = K[e.code]; if (k) input.current[k] = false }
    const blur = () => { input.current = { l: false, r: false, brake: false } }
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', blur)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', blur)
      scene.traverse((o) => {
        const m = o as THREE.Mesh
        m.geometry?.dispose()
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
        for (const x of mats) { (x as THREE.MeshLambertMaterial).map?.dispose(); x.dispose() }
      })
      ;(scene.background as THREE.Texture | null)?.dispose?.()
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }, [seed, lineup])

  const hold = (k: 'l' | 'r' | 'brake', on: boolean) => (e: React.PointerEvent) => { e.preventDefault(); input.current[k] = on }
  const btn = (k: 'l' | 'r' | 'brake', text: string, cls = '') => (
    <button className={'cgame__btn ' + cls} disabled={phase !== 'race'} onPointerDown={hold(k, true)} onPointerUp={hold(k, false)} onPointerLeave={hold(k, false)} onPointerCancel={hold(k, false)} onContextMenu={(e) => e.preventDefault()} aria-label={text}>{text}</button>
  )
  const me = results?.findIndex((r) => r.player) ?? -1

  return (
    <div className="game">
      <div className="cgame__stage kart__stage">
        <canvas ref={cv} className="kart__view" />
        <div className="kart__hud" ref={hud}>
          <span className="kart__chip" data-pos />
          <span className="kart__chip" data-lap />
          <span className="kart__chip" data-time />
          <div className="kart__speed"><i data-speed /></div>
          <div className="kart__msg" data-msg />
        </div>
        {phase === 'intro' && (
          <div className="stage__overlay">
            <p className="strong" style={{ color: '#fff', margin: 0 }}>{lineup[0].name} contre {lineup.slice(1).map((d) => d.name).join(', ')}</p>
            <p className="stage__keys">Le kart accélère seul : maintenez ◀ ▶ pour tourner, « Frein » dans les virages serrés. Au clavier : flèches. {KART_LAPS} tours, finissez dans les {KART_PODIUM} premiers.</p>
            <button className="btn btn--grad" onClick={() => startRef.current()}>Commencer</button>
          </div>
        )}
        {phase === 'end' && results && (
          <div className="stage__overlay kart__end">
            <p className="kart__title">{me === 0 ? 'Victoire !' : me < KART_PODIUM ? 'Sur le podium !' : 'Course terminée'}</p>
            <ol className="kart__board">
              {results.map((r, i) => (
                <li key={r.name} className={r.player ? 'is-me' : ''}><b>{i + 1}</b><i style={{ background: r.color }} />{r.name}<span>{formatKartTime(r.time * 1000)}</span></li>
              ))}
            </ol>
          </div>
        )}
      </div>
      <div className="cgame__pad">
        {btn('l', '◀')}
        {btn('brake', 'Frein')}
        {btn('r', '▶')}
      </div>
    </div>
  )
}
