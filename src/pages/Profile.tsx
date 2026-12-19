import { Link } from 'react-router-dom'
import { Header } from '../components/Header'
import { IconPlay } from '../components/Icons'
import { GAMES } from '../games/registry'
import { IS_LOCAL } from '../lib/config'
import { useAuth } from '../lib/auth'
import { useTheme, type ThemePref } from '../lib/theme'

const options: { value: ThemePref; label: string }[] = [
  { value: 'system', label: 'Auto' },
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
]

export default function Profile() {
  const { pseudo, signOut } = useAuth()
  const { pref, setPref } = useTheme()
  return (
    <div className="page">
      <Header />
      <main className="stack">
        <h1 className="title">{pseudo}</h1>
        <section className="card">
          <h2 className="card__title">Apparence</h2>
          <div className="segmented" role="radiogroup" aria-label="Thème">
            {options.map((o) => (
              <button key={o.value} role="radio" aria-checked={pref === o.value} className={pref === o.value ? 'is-on' : ''} onClick={() => setPref(o.value)}>
                {o.label}
              </button>
            ))}
          </div>
        </section>
        <section className="card">
          <div>
            <h2 className="card__title">S'entraîner</h2>
            <p className="muted small">Tous les mini-jeux, en dehors du jeu du jour. Ces parties ne sont pas enregistrées.</p>
          </div>
          <ul className="practice">
            {GAMES.map((g) => (
              <li key={g.id}>
                <Link to={`/essai/${g.id}`} className="practice__item">
                  <span className="practice__icon"><IconPlay size={16} /></span>
                  <span><span className="strong">{g.name}</span><br /><span className="muted small">{g.tagline}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        {IS_LOCAL && (
          <p className="muted small">Mode local : votre compte et vos scores sont enregistrés sur cet appareil uniquement, en attendant la base partagée.</p>
        )}
        <button className="btn btn--ghost" onClick={signOut}>Se déconnecter</button>
      </main>
    </div>
  )
}
