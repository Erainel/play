import type { Character } from '../lib/data'

export function initials(name: string) {
  return name.split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((s) => s[0]!.toUpperCase()).join('') || '?'
}

// Teintes bien distinctes : sans photo, chaque personnage garde une couleur reconnaissable.
const HUES = [258, 330, 200, 25, 150, 290, 0, 95]

/** Teinte propre à un personnage, pour les fonds sans photo. */
export const hueOf = (c: Character) => HUES[(c.id - 1 + HUES.length) % HUES.length]

export function Avatar({ character, size = 54 }: { character: Character; size?: number }) {
  const hue = hueOf(character)
  const style = character.photoUrl
    ? { width: size, height: size }
    : { width: size, height: size, background: `linear-gradient(140deg, hsl(${hue} 80% 62%), hsl(${(hue + 30) % 360} 75% 48%))`, color: '#fff' }
  return (
    <span className="avatar" style={style}>
      {character.photoUrl ? <img src={character.photoUrl} alt="" /> : <span style={{ fontSize: size * 0.34 }}>{initials(character.name)}</span>}
    </span>
  )
}
