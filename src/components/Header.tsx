import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { initials } from './Avatar'
import { IconFlame } from './Icons'

export function Header({ streak }: { streak?: number }) {
  const { pseudo } = useAuth()
  return (
    <header className="header">
      <Link to="/" className="brand" aria-label="play, accueil">
        <span className="brand__mark"><svg width="16" height="16" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" /></svg></span>
        play
      </Link>
      <div className="header__right">
        {streak !== undefined && streak > 0 && (
          <span className="chip" aria-label={`Série de ${streak} jours`}><span className="chip__icon"><IconFlame /></span>{streak}</span>
        )}
        <Link to="/profil" className="me" aria-label="Mon profil">{pseudo ? initials(pseudo) : '?'}</Link>
      </div>
    </header>
  )
}
