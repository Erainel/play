// Décor de Noël partagé par les jeux sur canvas (Drive, Home run…).

export function layer(W: number, camX: number, par: number, spacing: number, fn: (x: number, i: number) => void) {
  const off = -(camX * par) % spacing
  for (let x = off - spacing; x < W + spacing; x += spacing) fn(x, Math.floor((x - off + camX * par) / spacing))
}

export function reindeer(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, c: string) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
  ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.ellipse(0, -22, 22, 10, 0, 0, 7); ctx.fill()
  for (const lx of [-15, -8, 9, 16]) { ctx.beginPath(); ctx.moveTo(lx, -16); ctx.lineTo(lx, 0); ctx.stroke() }
  ctx.beginPath(); ctx.moveTo(16, -26); ctx.lineTo(24, -42); ctx.lineWidth = 7; ctx.stroke(); ctx.lineWidth = 3
  ctx.beginPath(); ctx.ellipse(29, -44, 8, 5, 0.3, 0, 7); ctx.fill()
  ctx.beginPath(); ctx.moveTo(24, -48); ctx.lineTo(18, -62); ctx.moveTo(21, -55); ctx.lineTo(13, -58); ctx.moveTo(26, -48); ctx.lineTo(30, -63); ctx.moveTo(28, -56); ctx.lineTo(36, -60); ctx.stroke()
  ctx.restore()
}

export function igloo(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save(); ctx.translate(x, y)
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 48, Math.PI, 0); ctx.fill()
  ctx.strokeStyle = '#C9BBF5'; ctx.lineWidth = 2; ctx.beginPath()
  for (const yy of [-16, -32]) { const r = Math.sqrt(48 * 48 - yy * yy); ctx.moveTo(-r, yy); ctx.lineTo(r, yy) }
  ctx.stroke()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(30, -18); ctx.arc(46, -18, 16, Math.PI, 0); ctx.lineTo(62, 0); ctx.fill()
  ctx.fillStyle = '#250F6B'; ctx.beginPath(); ctx.moveTo(36, 0); ctx.lineTo(36, -14); ctx.arc(46, -14, 10, Math.PI, 0); ctx.lineTo(56, 0); ctx.fill()
  ctx.restore()
}

export function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) }
  ctx.fill()
}

