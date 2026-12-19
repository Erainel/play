// Décor 3D du Kart des neiges : route, talus, arches, sapins, igloos, neige qui tombe.
import * as THREE from 'three'
import { HALF, N, NM, P, TG, TRACK_LEN, WALL } from './track'

export const mat = (c: THREE.ColorRepresentation, o: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color: c, ...o })

export function canvasTexture(draw: (x: CanvasRenderingContext2D, w: number, h: number) => void, w = 256, h = 256, repeat = false) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d')!, w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 4
  return t
}

function ribbon(scene: THREE.Scene, off0: number, off1: number, y: number, material: THREE.Material, vRepeat: number) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  for (let i = 0; i <= N; i++) {
    const k = i % N, p = P[k], n = NM[k]
    pos.push(p.x + n.x * off0, y, p.z + n.z * off0, p.x + n.x * off1, y, p.z + n.z * off1)
    const v = (i / N) * vRepeat
    uv.push(0, v, 1, v)
    if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  scene.add(new THREE.Mesh(g, material))
}

function snowBank(scene: THREE.Scene, side: 1 | -1) {
  const pos: number[] = [], idx: number[] = []
  for (let i = 0; i <= N; i++) {
    const k = i % N, p = P[k], n = NM[k], o = side * (WALL + 0.2), o2 = side * (WALL + 3)
    pos.push(p.x + n.x * o, 0, p.z + n.z * o, p.x + n.x * (o + side * 0.8), 1.6, p.z + n.z * (o + side * 0.8), p.x + n.x * o2, 1.2, p.z + n.z * o2)
    if (i < N) { const a = i * 3; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  scene.add(new THREE.Mesh(g, mat(0xf4f1ff, { side: THREE.DoubleSide })))
}

function nearTrack(x: number, z: number, margin: number) {
  const m = margin + 9
  for (let i = 0; i < N; i += 7) { const p = P[i]; if ((p.x - x) ** 2 + (p.z - z) ** 2 < m * m) return true }
  return false
}

export function buildScene(scene: THREE.Scene, rnd: () => number) {
  scene.background = canvasTexture((x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#130835'); g.addColorStop(0.45, '#250F6B'); g.addColorStop(0.75, '#451DC7'); g.addColorStop(1, '#896BE9')
    x.fillStyle = g; x.fillRect(0, 0, w, h)
  }, 4, 256)
  scene.fog = new THREE.Fog(0x2a1680, 220, 760)
  scene.add(new THREE.HemisphereLight(0xd8ceff, 0x3a2f5e, 1.15))
  const sun = new THREE.DirectionalLight(0xffffff, 1.1)
  sun.position.set(-200, 300, 120)
  scene.add(sun)

  const road = canvasTexture((x, w, h) => {
    x.fillStyle = '#3A2F5E'; x.fillRect(0, 0, w, h)
    for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(255,255,255,${rnd() * 0.05})`; x.fillRect(rnd() * w, rnd() * h, 3, 3) }
    x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(w / 2 - 3, 0, 6, h * 0.45)
  }, 256, 256, true)
  ribbon(scene, -HALF, HALF, 0.05, mat(0xffffff, { map: road, side: THREE.DoubleSide }), TRACK_LEN / 26)
  const curb = canvasTexture((x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#D62839'; x.fillRect(0, (i * h) / 8, w, h / 8) } }, 16, 128, true)
  ribbon(scene, HALF, HALF + 2.2, 0.08, mat(0xffffff, { map: curb, side: THREE.DoubleSide }), TRACK_LEN / 10)
  ribbon(scene, -HALF - 2.2, -HALF, 0.08, mat(0xffffff, { map: curb, side: THREE.DoubleSide }), TRACK_LEN / 10)
  snowBank(scene, 1); snowBank(scene, -1)
  ribbon(scene, HALF + 2.2, WALL + 0.2, 0.03, mat(0xf7f5ff, { side: THREE.DoubleSide }), 1)
  ribbon(scene, -WALL - 0.2, -HALF - 2.2, 0.03, mat(0xf7f5ff, { side: THREE.DoubleSide }), 1)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), mat(0xe9e4fb))
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05
  scene.add(ground)

  // Ligne d'arrivée en damier.
  const check = canvasTexture((x, w, h) => { const s = w / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#130835' : '#ffffff'; x.fillRect(i * s, (j * h) / 2, s, h / 2) } }, 256, 64)
  const line = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 3.5), mat(0xffffff, { map: check }))
  line.rotation.x = -Math.PI / 2
  const holder = new THREE.Group()
  holder.add(line); holder.position.copy(P[0]).setY(0.12); holder.rotation.y = Math.atan2(TG[0].x, TG[0].z)
  scene.add(holder)

  // Arches avec guirlandes.
  const arch = (i: number, label?: string) => {
    const g = new THREE.Group()
    g.position.copy(P[i]); g.rotation.y = Math.atan2(TG[i].x, TG[i].z)
    g.add(new THREE.Mesh(new THREE.TorusGeometry(HALF + 3, 1.1, 8, 40, Math.PI), mat(0xffffff)))
    const gar = new THREE.Mesh(new THREE.TorusGeometry(HALF + 3, 0.55, 6, 40, Math.PI), mat(0x1e8c4e, { emissive: 0x0b3d22 }))
    gar.position.z = 0.9; g.add(gar)
    for (let k = 0; k < 12; k++) {
      const a = (k / 11) * Math.PI, cols = [0xd62839, 0xffd166, 0x6d4aff]
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), mat(cols[k % 3], { emissive: cols[k % 3], emissiveIntensity: 0.35 }))
      b.position.set(Math.cos(a) * (HALF + 3), Math.sin(a) * (HALF + 3), 1.4); g.add(b)
    }
    if (label) {
      const tx = canvasTexture((x, w, h) => { x.fillStyle = '#250F6B'; x.fillRect(0, 0, w, h); x.fillStyle = '#FFD166'; x.font = '800 72px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(label, w / 2, h / 2 + 26) }, 512, 128)
      const ban = new THREE.Mesh(new THREE.PlaneGeometry(22, 5.5), new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide }))
      ban.position.set(0, HALF + 3, 0); ban.rotation.y = Math.PI; g.add(ban)
    }
    scene.add(g)
  }
  arch(0, 'ARRIVÉE'); arch(Math.floor(N * 0.33)); arch(Math.floor(N * 0.62))

  // Sapins (instanciés pour rester léger sur téléphone).
  const TN = 320, d = new THREE.Object3D()
  const trees = new THREE.InstancedMesh(new THREE.ConeGeometry(4, 11, 7), mat(0x1c4a3a), TN)
  const caps = new THREE.InstancedMesh(new THREE.ConeGeometry(2.2, 3.4, 7), mat(0xffffff), TN)
  let n = 0, guard = 0
  while (n < TN && guard++ < 20000) {
    const x = (rnd() - 0.5) * 1300, z = (rnd() - 0.5) * 1100 + 120
    if (nearTrack(x, z, HALF + 10)) continue
    const s = 0.7 + rnd() * 0.9
    d.position.set(x, 6.5 * s, z); d.scale.set(s, s, s); d.rotation.y = rnd() * 6; d.updateMatrix(); trees.setMatrixAt(n, d.matrix)
    d.position.y = 10.6 * s; d.updateMatrix(); caps.setMatrixAt(n, d.matrix)
    n++
  }
  trees.count = caps.count = n
  scene.add(trees, caps)
  // Igloos.
  let placed = 0; guard = 0
  while (placed < 8 && guard++ < 3000) {
    const x = (rnd() - 0.5) * 1000, z = (rnd() - 0.5) * 800 + 120, r = 7 + rnd() * 4
    if (nearTrack(x, z, HALF + 26)) continue
    const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xffffff))
    dome.position.set(x, 0, z); scene.add(dome); placed++
  }
  // Montagnes à l'horizon.
  for (let k = 0; k < 22; k++) {
    const a = (k / 22) * Math.PI * 2, r = 900 + rnd() * 120, h = 120 + rnd() * 140
    const m = new THREE.Mesh(new THREE.ConeGeometry(110 + rnd() * 60, h, 6), mat(0x896be9))
    m.position.set(Math.cos(a) * r, h / 2 - 5, Math.sin(a) * r + 120); scene.add(m)
    const cap = new THREE.Mesh(new THREE.ConeGeometry(46, h * 0.32, 6), mat(0xffffff))
    cap.position.set(m.position.x, h * 0.84 - 5, m.position.z); scene.add(cap)
  }
}

/** Kart avec pilote : la tête est un panneau toujours tourné vers la caméra, avec le visage du personnage. */
export function makeKart(color: string, face: HTMLCanvasElement) {
  const g = new THREE.Group(), body = new THREE.Group()
  g.add(body)
  const c = new THREE.Color(color), dark = c.clone().multiplyScalar(0.7), wheels: THREE.Mesh[] = []
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); body.add(o); return o }
  add(new THREE.BoxGeometry(3.2, 1, 4.6), mat(c), 0, 1, 0)
  add(new THREE.BoxGeometry(2.6, 0.7, 1.4), mat(dark), 0, 0.9, 2.8)
  add(new THREE.BoxGeometry(3.4, 0.5, 0.6), mat(0xffffff), 0, 0.7, 3.5)
  add(new THREE.BoxGeometry(2, 1.6, 0.6), mat(0x130835), 0, 1.9, -1.4)
  for (const [x, z] of [[-1.85, 1.6], [1.85, 1.6], [-1.85, -1.6], [1.85, -1.6]]) {
    const geo = new THREE.CylinderGeometry(0.75, 0.75, 0.7, 14); geo.rotateZ(Math.PI / 2)
    wheels.push(add(geo, mat(0x130835), x, 0.75, z))
  }
  add(new THREE.CylinderGeometry(0.9, 1.1, 1.9, 10), mat(c), 0, 2.6, -0.6)
  add(new THREE.CylinderGeometry(0.95, 0.95, 0.28, 10), mat(0xffffff), 0, 3.5, -0.6)
  const tex = new THREE.CanvasTexture(face)
  tex.colorSpace = THREE.SRGBColorSpace
  const head = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex }))
  head.scale.set(3.4, 3.4, 1); head.position.set(0, 5.1, -0.6)
  body.add(head)
  return { g, body, wheels, tex }
}
