// Outils partagés par les jeux dessinés sur canvas.
import { useEffect, useRef } from 'react'
import type { Character } from '../lib/data'
import { hueOf, initials } from '../components/Avatar'

/**
 * Tête d'un personnage prête à dessiner : sa photo détourée si elle existe, sinon un rond
 * à sa couleur avec ses initiales. Sans personnage, un visage neutre.
 */
export function faceSprite(c: Character | null, onLoad?: () => void): HTMLCanvasElement {
  const S = 160
  const cv = document.createElement('canvas')
  cv.width = S
  cv.height = S
  const x = cv.getContext('2d')!
  const hue = c ? hueOf(c) : 30
  const g = x.createLinearGradient(0, 0, S, S)
  g.addColorStop(0, c ? `hsl(${hue} 80% 64%)` : '#F6D7C0')
  g.addColorStop(1, c ? `hsl(${(hue + 30) % 360} 75% 48%)` : '#E8BC9C')
  x.fillStyle = g
  x.beginPath()
  x.arc(S / 2, S / 2, S / 2 - 4, 0, 7)
  x.fill()
  if (c) {
    x.fillStyle = '#fff'
    x.font = `800 ${S * 0.36}px "Plus Jakarta Sans", system-ui, sans-serif`
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.fillText(initials(c.name), S / 2, S / 2 + 4)
  } else {
    x.fillStyle = '#2B2340'
    x.beginPath()
    x.arc(S * 0.37, S * 0.46, 7, 0, 7)
    x.arc(S * 0.63, S * 0.46, 7, 0, 7)
    x.fill()
    x.strokeStyle = '#2B2340'
    x.lineWidth = 5
    x.beginPath()
    x.arc(S / 2, S * 0.58, 18, 0.3, Math.PI - 0.3)
    x.stroke()
  }
  if (c?.photoUrl) {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      const r = Math.min(S / img.naturalWidth, S / img.naturalHeight)
      const w = img.naturalWidth * r, h = img.naturalHeight * r
      x.clearRect(0, 0, S, S)
      x.drawImage(img, (S - w) / 2, (S - h) / 2, w, h)
      onLoad?.()
    }
    img.src = c.photoUrl
  }
  return cv
}

/** Boucle d'animation : appelle tick(dt en secondes) à chaque image tant que le composant est monté. */
export function useLoop(tick: (dt: number) => void) {
  const ref = useRef(tick)
  useEffect(() => { ref.current = tick })
  useEffect(() => {
    let raf = 0, last = performance.now()
    const step = (now: number) => {
      ref.current(Math.min(0.05, (now - last) / 1000))
      last = now
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [])
}

/** Position d'un pointeur dans le repère interne du canvas. */
export function canvasPoint(cv: HTMLCanvasElement, e: { clientX: number; clientY: number }) {
  const r = cv.getBoundingClientRect()
  return { x: ((e.clientX - r.left) / r.width) * cv.width, y: ((e.clientY - r.top) / r.height) * cv.height }
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** Panneau de fin ou de message, dessiné au centre du canvas. */
export function panel(ctx: CanvasRenderingContext2D, W: number, H: number, title: string, lines: string[]) {
  ctx.fillStyle = 'rgba(12,11,22,.62)'
  ctx.fillRect(0, 0, W, H)
  const w = Math.min(W - 60, 620), h = 110 + lines.length * 40, x = (W - w) / 2, y = (H - h) / 2
  const g = ctx.createLinearGradient(x, y, x + w, y + h)
  g.addColorStop(0, '#6D4AFF')
  g.addColorStop(1, '#D23C78')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, 26)
  ctx.fill()
  ctx.textAlign = 'center'
  ctx.fillStyle = '#fff'
  ctx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText(title, W / 2, y + 66)
  ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif'
  lines.forEach((l, i) => ctx.fillText(l, W / 2, y + 112 + i * 40))
  ctx.textAlign = 'left'
}
