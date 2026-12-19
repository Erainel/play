// Kart des neiges : course en 3D sur circuit enneigé contre des rivaux qui ont la tête des personnages.
// Objets ramassés dans les boîtes-cadeaux : boule de neige, boule téléguidée, comète bleue, clémentine,
// traîneau-fusée et chocolat chaud (repris du jeu du calendrier de l'avent).
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import type { GameProps } from '../types'
import type { Character } from '../../lib/data'
import { hueOf } from '../../components/Avatar'
import { faceSprite } from '../canvas'
import { rng } from '../../lib/random'
import { HALF, N, NM, P, TG, WALL, angDiff, at, lateral, nearestIdx } from './track'
import { buildScene, canvasTexture, makeKart, mat } from './scene'
import { KART_LAPS, KART_PODIUM, KART_RACERS, formatKartTime } from './def'
import '../common.css'
import './kart.css'

const VMAX = 64, VACC = 34, BRAKE = 60, DRAG = 10, TURN = 1.75
const FILLERS = ['Lutin', 'Flocon', 'Grelot', 'Givre', 'Bûche']
const FILL_COLORS = ['#04C46A', '#4682B4', '#F28C28', '#8F00FF', '#C9BBF5']

type ItemType = 'snow' | 'home' | 'comet' | 'peel' | 'rocket' | 'choc'
const ITEMS: Record<ItemType, { icon: string; name: string }> = {
  snow: { icon: '❄', name: 'Boule de neige' }, home: { icon: '🔴', name: 'Boule téléguidée' }, comet: { icon: '☄', name: 'Comète bleue' },
  peel: { icon: '🍊', name: 'Clémentine' }, rocket: { icon: '🛷', name: 'Traîneau-fusée' }, choc: { icon: '☕', name: 'Chocolat chaud' },
}
const ITEM_KEYS = Object.keys(ITEMS) as ItemType[]
// Plus on est loin, meilleurs sont les objets.
function rollItem(rank: number): ItemType {
  const r = Math.random()
  if (rank === 1) return r < 0.45 ? 'peel' : r < 0.9 ? 'snow' : 'home'
  if (rank <= 3) return r < 0.3 ? 'snow' : r < 0.65 ? 'home' : r < 0.8 ? 'peel' : 'choc'
  if (rank <= 5) return r < 0.15 ? 'snow' : r < 0.5 ? 'home' : r < 0.8 ? 'choc' : r < 0.9 ? 'comet' : 'rocket'
  return r < 0.3 ? 'rocket' : r < 0.6 ? 'choc' : r < 0.8 ? 'home' : 'comet'
}

interface Racer {
  name: string; color: string; player: boolean; face: HTMLCanvasElement
  x: number; z: number; hd: number; sp: number; idx: number; lap: number; half: boolean; prevF?: number; prog: number
  boost: number; spin: number; offroad: boolean; finished: boolean; time: number
  skill: number; lane: number; laneT: number; rubber: number
  item: ItemType | null; roll: number; rocket: number; inv: number; useT: number; rank: number
  mesh: ReturnType<typeof makeKart>
}
interface Shot {
  type: ItemType; x: number; z: number; dx: number; dz: number; sp: number; m: THREE.Object3D
  life: number; owner: Racer; arm: number; idx: number; target: Racer | null
}
interface Result { name: string; time: number; player: boolean; color: string }

const colorOf = (c: Character) => `hsl(${hueOf(c)} 75% 55%)`

export default function Kart({ seed, character, characters, onFinish }: GameProps) {
  const cv = useRef<HTMLCanvasElement>(null)
  const hud = useRef<HTMLDivElement>(null)
  const input = useRef({ l: false, r: false, brake: false })
  const useRef_ = useRef<() => void>(() => {})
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

    // Boîtes-cadeaux : chaque boîte donne un objet tiré selon la position.
    const giftTex = canvasTexture((x, w, h) => {
      x.fillStyle = '#04F06A'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(w * 0.42, 0, w * 0.16, h); x.fillRect(0, h * 0.42, w, h * 0.16)
      x.fillStyle = '#027835'; x.fillRect(0, 0, w, 6); x.fillRect(0, h - 6, w, 6)
    }, 128, 128)
    const boxGeo = new THREE.BoxGeometry(2.6, 2.6, 2.6), boxMat = mat(0xffffff, { map: giftTex, emissive: 0x027835, emissiveIntensity: 0.25 })
    const boxes: { m: THREE.Mesh; t: number }[] = []
    for (const f of [0.16, 0.44, 0.72]) for (const lat of [-9, -3, 3, 9]) {
      const p = at(Math.floor(f * N), lat), m = new THREE.Mesh(boxGeo, boxMat)
      m.position.set(p.x, 2.2, p.z); scene.add(m); boxes.push({ m, t: 0 })
    }
    // Projectiles : géométries et matériaux partagés.
    const G = {
      ball: new THREE.SphereGeometry(1.2, 14, 10), peel: new THREE.TorusGeometry(1.1, 0.45, 6, 10), comet: new THREE.OctahedronGeometry(1.8), boom: new THREE.SphereGeometry(1, 16, 12),
    }
    const MT = {
      snow: mat(0xffffff, { emissive: 0x9fc3e0, emissiveIntensity: 0.3 }), home: mat(0xd62839, { emissive: 0x7a0f1c }),
      comet: mat(0x4682b4, { emissive: 0x2a66ff, emissiveIntensity: 0.8 }), peel: mat(0xf28c28),
      boom: new THREE.MeshBasicMaterial({ color: 0x6fa8ff, transparent: true, opacity: 0.7 }),
    }
    let shots: Shot[] = []
    const booms: { m: THREE.Mesh; t: number }[] = []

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
        boost: 0, spin: 0, offroad: false, finished: false, time: 0, skill: 0.88 + rnd() * 0.08, lane: (rnd() - 0.5) * 12, laneT: 0, rubber: 1, mesh,
        item: null, roll: 0, rocket: 0, inv: 0, useT: 2 + rnd() * 4, rank: slot + 1,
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
      if (k.inv > 0 || k.finished) return false
      k.spin = dur; k.sp *= 0.25; k.boost = 0
      if (k.player) say(why)
      return true
    }
    const ranked = () => [...racers].sort((a, b) => b.prog - a.prog)
    const useItem = (k: Racer) => {
      if (!k.item || k.roll > 0 || k.spin > 0 || state !== 'race') return
      const type = k.item as ItemType, fx = Math.sin(k.hd), fz = Math.cos(k.hd)
      k.item = null
      if (type === 'choc') { k.boost = 1.6; return }
      if (type === 'rocket') { k.rocket = 3.6; k.inv = 3.8; return }
      if (type === 'peel') {
        const m = new THREE.Mesh(G.peel, MT.peel); m.rotation.x = -Math.PI / 2; m.position.set(k.x - fx * 5, 0.5, k.z - fz * 5); scene.add(m)
        shots.push({ type, x: m.position.x, z: m.position.z, dx: 0, dz: 0, sp: 0, m, life: 60, owner: k, arm: 0.4, idx: k.idx, target: null })
        return
      }
      const m = new THREE.Mesh(type === 'comet' ? G.comet : G.ball, MT[type])
      m.position.set(k.x + fx * 4, type === 'comet' ? 9 : 1.3, k.z + fz * 4); scene.add(m)
      const it: Shot = { type, x: m.position.x, z: m.position.z, dx: fx, dz: fz, sp: type === 'snow' ? 110 : type === 'home' ? 100 : 135, m,
        life: type === 'comet' ? 14 : type === 'home' ? 8 : 5, owner: k, arm: 0.25, idx: k.idx, target: null }
      if (type === 'home') { const r = ranked(), i = r.indexOf(k); it.target = i > 0 ? r[i - 1] : null }
      if (type === 'comet') { const r = ranked().filter((x) => !x.finished); it.target = r[0] === k ? r[1] ?? null : r[0] }
      shots.push(it)
    }
    useRef_.current = () => useItem(me)
    function updateShots(dt: number) {
      for (const it of shots) {
        it.life -= dt; it.arm -= dt
        if (it.type === 'peel') {
          for (const k of racers) if ((it.arm <= 0 || k !== it.owner) && (k.x - it.x) ** 2 + (k.z - it.z) ** 2 < 9) {
            if (hit(k, 1.1, 'Glissade sur une clémentine !') || k.inv > 0) { it.life = 0; break }
          }
          continue
        }
        if (it.type === 'home') {
          const t = it.target
          let tx: number, tz: number
          if (t && !t.finished && (t.x - it.x) ** 2 + (t.z - it.z) ** 2 < 70 * 70) { tx = t.x; tz = t.z } else { const q = P[(it.idx + 28) % N]; tx = q.x; tz = q.z }
          const dx = tx - it.x, dz = tz - it.z, l = Math.hypot(dx, dz) || 1
          it.dx += (dx / l - it.dx) * Math.min(1, dt * 5); it.dz += (dz / l - it.dz) * Math.min(1, dt * 5)
          const ll = Math.hypot(it.dx, it.dz) || 1; it.dx /= ll; it.dz /= ll
        }
        if (it.type === 'comet') {
          const t = it.target
          if (!t) { it.life = 0; continue }
          const dx = t.x - it.x, dz = t.z - it.z, l = Math.hypot(dx, dz)
          if (l < 4) {
            for (const k of racers) if ((k.x - t.x) ** 2 + (k.z - t.z) ** 2 < 144) hit(k, 2, 'Comète bleue !')
            it.life = 0
            const b = new THREE.Mesh(G.boom, MT.boom); b.position.set(t.x, 2, t.z); scene.add(b); booms.push({ m: b, t: 0.6 })
            continue
          }
          it.dx = dx / l; it.dz = dz / l; it.m.rotation.y += dt * 8
        }
        it.x += it.dx * it.sp * dt; it.z += it.dz * it.sp * dt
        if (it.type !== 'comet') {
          it.idx = nearestIdx(it.x, it.z, it.idx)
          const n = NM[it.idx], off = lateral(it.x, it.z, it.idx)
          if (Math.abs(off) > WALL - 1) {
            if (it.type === 'snow') { const d = it.dx * n.x + it.dz * n.z; it.dx -= 2 * d * n.x; it.dz -= 2 * d * n.z }
            it.x -= n.x * (off - Math.sign(off) * (WALL - 1.2)); it.z -= n.z * (off - Math.sign(off) * (WALL - 1.2))
          }
          for (const k of racers) {
            if (k === it.owner && it.arm > 0) continue
            if ((k.x - it.x) ** 2 + (k.z - it.z) ** 2 < 3.4 * 3.4) { hit(k, 1.2, it.type === 'snow' ? 'Boule de neige !' : 'Boule téléguidée !'); it.life = 0; break }
          }
          it.m.rotation.x += dt * 10
        }
        it.m.position.x = it.x; it.m.position.z = it.z
      }
      for (const it of shots) if (it.life <= 0) scene.remove(it.m)
      shots = shots.filter((it) => it.life > 0)
      for (const b of booms) { b.t -= dt; b.m.scale.setScalar(1 + (0.6 - b.t) * 20); (b.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, b.t) ; if (b.t <= 0) scene.remove(b.m) }
      for (let i = booms.length - 1; i >= 0; i--) if (booms[i].t <= 0) booms.splice(i, 1)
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
      k.inv = Math.max(0, k.inv - dt)
      if (k.rocket > 0) {
        k.rocket -= dt
        const tgt = P[(k.idx + 22) % N]
        k.hd += angDiff(Math.atan2(tgt.x - k.x, tgt.z - k.z), k.hd) * Math.min(1, dt * 6)
        k.sp += (110 - k.sp) * Math.min(1, dt * 3)
        for (const o of racers) if (o !== k && (o.x - k.x) ** 2 + (o.z - k.z) ** 2 < 16) hit(o, 1, 'Percuté par un traîneau-fusée !')
      } else if (k.spin > 0) { k.spin -= dt; k.mesh.body.rotation.y += dt * 14; k.sp *= Math.pow(0.2, dt) }
      else {
        k.mesh.body.rotation.y *= Math.pow(0.001, dt)
        let max = (k.boost > 0 ? VMAX * 1.4 : VMAX) * (k.player ? 1 : k.skill * k.rubber)
        if (k.offroad && k.boost <= 0) max *= 0.55
        if (thr > 0) k.sp += VACC * thr * (1 - Math.max(0, k.sp) / max) * dt * (k.boost > 0 ? 2.2 : 1)
        else if (thr < 0) k.sp -= (k.sp > 0 ? BRAKE : VACC * 0.5) * dt
        else k.sp -= Math.sign(k.sp) * Math.min(Math.abs(k.sp), DRAG * dt)
        if (k.sp > max) k.sp -= Math.min(k.sp - max, (k.offroad ? 55 : 30) * dt)
        k.sp = Math.max(-18, k.sp)
        k.hd -= steer * TURN * Math.min(1, Math.abs(k.sp) / 16) * Math.sign(k.sp || 1) * dt
      }
      k.boost = Math.max(0, k.boost - dt)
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
      if (k.roll > 0) k.roll -= dt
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
      const rk = ranked()
      for (const k of racers) { k.rank = rk.indexOf(k) + 1; if (!k.player) { const gap = k.prog - me.prog; k.rubber = gap > 0.12 ? 0.93 : gap < -0.15 ? 1.07 : 1 } }
      for (const k of racers) {
        let thr = 0, steer = 0
        if (racing) {
          if (k.player && !k.finished) { const inp = input.current; thr = inp.brake ? -1 : 1; steer = (inp.r ? 1 : 0) - (inp.l ? 1 : 0) }
          else {
            thr = k.finished ? 0.6 : 1; steer = aiSteer(k, dt)
            if (!k.player && k.item && k.roll <= 0 && (k.useT -= dt) <= 0) {
              const t = k.item!
              if (!(t === 'peel' || t === 'snow' || t === 'home') || k.rank > 1 || Math.random() < 0.5) { useItem(k); k.useT = 1.5 + Math.random() * 4 }
            }
          }
        }
        updateKart(k, dt, thr, steer)
      }
      separate()
      const now = performance.now()
      for (const b of boxes) {
        if (b.t > 0) { b.t -= dt; b.m.visible = b.t <= 0; continue }
        b.m.rotation.y += dt * 1.6; b.m.rotation.x = Math.sin(now / 600) * 0.3; b.m.position.y = 2.2 + Math.sin(now / 400 + b.m.position.x) * 0.4
        for (const k of racers) if ((k.x - b.m.position.x) ** 2 + (k.z - b.m.position.z) ** 2 < 11) {
          b.t = 2.5; b.m.visible = false
          if (!k.item && k.roll <= 0) { k.item = rollItem(k.rank); k.roll = k.player ? 1 : 0.2 }
          break
        }
      }
      if (racing) updateShots(dt)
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
        camera.fov += ((me.boost > 0 || me.rocket > 0 ? 76 : 66) - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix()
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
        const slot = h.querySelector('[data-item]') as HTMLElement
        slot.textContent = me.roll > 0 ? ITEMS[ITEM_KEYS[Math.floor(me.roll * 14) % ITEM_KEYS.length]].icon : me.item ? ITEMS[me.item].icon : ''
        slot.classList.toggle('is-ready', !!me.item && me.roll <= 0)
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

    const K: Record<string, 'l' | 'r' | 'brake'> = { ArrowLeft: 'l', KeyA: 'l', KeyQ: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'brake', KeyS: 'brake' }
    const down = (e: KeyboardEvent) => {
      if ((e.code === 'Space' || e.code === 'KeyX' || e.code === 'KeyE') && !e.repeat) { useItem(me); e.preventDefault(); return }
      const k = K[e.code]; if (k) { input.current[k] = true; e.preventDefault() }
    }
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
          <span className="kart__item" data-item />
          <div className="kart__speed"><i data-speed /></div>
          <div className="kart__msg" data-msg />
        </div>
        {phase === 'intro' && (
          <div className="stage__overlay">
            <p className="strong" style={{ color: '#fff', margin: 0 }}>{lineup[0].name} contre {lineup.slice(1).map((d) => d.name).join(', ')}</p>
            <p className="stage__keys">Le kart accélère seul : maintenez ◀ ▶ pour tourner, « Frein » dans les virages serrés. Passez dans les cadeaux verts et lancez l'objet avec « Objet ». Au clavier : flèches et Espace. {KART_LAPS} tours, finissez dans les {KART_PODIUM} premiers.</p>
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
        <button className="cgame__btn is-main" disabled={phase !== 'race'} onPointerDown={(e) => { e.preventDefault(); useRef_.current() }} onContextMenu={(e) => e.preventDefault()}>Objet</button>
        {btn('r', '▶')}
      </div>
    </div>
  )
}
