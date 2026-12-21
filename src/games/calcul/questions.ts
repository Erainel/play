import { rng } from '../../lib/random'

export interface Question { text: string; answer: number }

/** Série de 10 calculs de difficulté croissante. Tous les résultats sont des entiers positifs (pas de touche « − »). */
export function makeQuestions(seed: number, count = 10): Question[] {
  const r = rng(seed)
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1))
  return Array.from({ length: count }, (_, i) => {
    if (i < 3) {
      const a = int(12, 59), b = int(11, 39)
      return r() < 0.5 ? { text: `${a} + ${b}`, answer: a + b } : { text: `${a + b} − ${b}`, answer: a }
    }
    if (i < 6) {
      const a = int(3, 9), b = int(4, 12)
      return { text: `${a} × ${b}`, answer: a * b }
    }
    if (i < 8) {
      const a = int(48, 160), b = int(27, 89)
      if (r() < 0.5) return { text: `${a} + ${b}`, answer: a + b }
      // Soustraction : toujours le plus grand moins le plus petit, résultat strictement positif.
      const hi = Math.max(a, b), lo = Math.min(a, b) === hi ? hi - 13 : Math.min(a, b)
      return { text: `${hi} − ${lo}`, answer: hi - lo }
    }
    const a = int(11, 19), b = int(3, 9)
    return r() < 0.5 ? { text: `${a} × ${b}`, answer: a * b } : { text: `${a * b} ÷ ${b}`, answer: a }
  })
}

