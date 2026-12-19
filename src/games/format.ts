export function formatSeconds(ms: number, digits = 1) {
  return `${(ms / 1000).toLocaleString('fr-FR', { minimumFractionDigits: digits, maximumFractionDigits: digits })} s`
}

export function formatPoints(v: number) {
  return `${v.toLocaleString('fr-FR')} pt${Math.abs(v) > 1 ? 's' : ''}`
}
