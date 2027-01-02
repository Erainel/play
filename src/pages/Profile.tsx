import { Header } from '../components/Header'
import { IS_LOCAL } from '../lib/config'
import { useAuth } from '../lib/auth'
import { useTheme, type ThemePref } from '../lib/theme'
import { useInstall } from '../lib/install'
import { InstallSteps } from '../components/Install'
import { Link } from 'react-router-dom'
import { useIsAdmin } from '../lib/admin'
import { GAMES, UPCOMING_GAMES } from '../games/registry'
import { usePush } from '../lib/push'

const options: { value: ThemePref; label: string }[] = [
  { value: 'system', label: 'Auto' },
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
]

export default function Profile() {
  const { pseudo, signOut } = useAuth()
  const { pref, setPref } = useTheme()
  const { platform } = useInstall()
  const admin = useIsAdmin()
  const push = usePush()
  const games = [...GAMES, ...UPCOMING_GAMES].sort((a, b) => a.name.localeCompare(b.name, 'fr'))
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
          <div className="notif">
            <div>
              <h2 className="card__title">Notifications</h2>
              <p className="muted small">Être prévenu quand un autre joueur vous dépasse au classement du jour (au plus une fois toutes les 30 min).</p>
            </div>
            {(push.state === 'on' || push.state === 'off') && (
              <button role="switch" aria-checked={push.state === 'on'} aria-label="Notifications" disabled={push.busy}
                className={'switch' + (push.state === 'on' ? ' is-on' : '')}
                onClick={() => (push.state === 'on' ? push.disable() : push.enable())}>
                <span className="switch__knob" />
              </button>
            )}
          </div>
          {push.state === 'on' && <p className="small notif__status">Activées sur cet appareil.</p>}
          {push.state === 'ios-install' && <p className="muted small">Sur iPhone et iPad, installez d'abord l'app sur l'écran d'accueil (voir plus bas), puis ouvrez-la depuis son icône pour activer les notifications.</p>}
          {push.state === 'denied' && <p className="muted small">Les notifications sont bloquées pour play. Autorisez-les dans les réglages de votre téléphone, puis revenez ici.</p>}
          {push.state === 'unsupported' && <p className="muted small">Ce navigateur ne permet pas les notifications.</p>}
          {push.error && <p className="small notif__error">{push.error}</p>}
        </section>
        {admin && (
          <section className="card">
            <div>
              <h2 className="card__title">Entraînement <span className="admin__tag">admin</span></h2>
              <p className="muted small">Tous les mini-jeux, avec tous les personnages. Les scores ne sont pas enregistrés.</p>
            </div>
            <ul className="practice">
              {games.map((g) => (
                <li key={g.id}><Link to={`/essai/${g.id}`} className="practice__item"><span className="strong">{g.name}</span><span className="muted small">{g.tagline}</span></Link></li>
              ))}
            </ul>
          </section>
        )}
        {platform !== 'installed' && (
          <section className="card">
            <div>
              <h2 className="card__title">Installer l'app</h2>
              <p className="muted small">Ajoutez play à l'écran d'accueil pour l'ouvrir en un geste, en plein écran.</p>
            </div>
            <InstallSteps />
          </section>
        )}
        {IS_LOCAL && (
          <p className="muted small">Mode local : votre compte et vos scores sont enregistrés sur cet appareil uniquement.</p>
        )}
        <button className="btn btn--ghost" onClick={async () => { if (push.state === 'on') await push.disable(); signOut() }}>Se déconnecter</button>
      </main>
    </div>
  )
}
