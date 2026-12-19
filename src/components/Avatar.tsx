import type { Character } from '../lib/data'

export function initials(name: string) {
  return name.split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((s) => s[0]!.toUpperCase()).join('') || '?'
}

export function Avatar({ character, size = 54 }: { character: Character; size?: number }) {
  return (
    <span className="avatar" style={{ width: size, height: size }}>
      {character.photoUrl ? <img src={character.photoUrl} alt="" /> : <span style={{ fontSize: size * 0.32 }}>{initials(character.name)}</span>}
    </span>
  )
}
