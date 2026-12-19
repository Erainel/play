// Comparaison souple d'une proposition avec la réponse : sans accents, sans article, singulier ou pluriel.
const ARTICLES = /^(le|la|les|l|un|une|des|du|de la|de l)\s+/

export function normalizeGuess(s: string) {
  let t = s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae')
  t = t.replace(/[’']/g, ' ').replace(/[^a-z0-9 -]/g, ' ').replace(/\s+/g, ' ').trim()
  t = t.replace(ARTICLES, '')
  t = t.replace(/[ -]/g, '')
  return t.length > 3 ? t.replace(/(s|x)$/, '') : t
}

export function isRight(guess: string, answers: string[]) {
  const g = normalizeGuess(guess)
  return g.length > 0 && answers.some((a) => normalizeGuess(a) === g)
}
