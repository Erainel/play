import { Link } from 'react-router-dom'
import { Header } from '../components/Header'
import { MonthCalendar } from '../components/MonthCalendar'
import { Avatar } from '../components/Avatar'
import { IconClock, IconLock, IconPlay, IconTarget, IconUser } from '../components/Icons'
import { formatLong, parseKey } from '../lib/dates'
import { nextUnlock, unlockedCharacters } from '../lib/data'
import { useProgress } from '../lib/useProgress'
import { InstallBanner } from '../components/Install'
import { UnlockCinematic } from '../components/Unlock'
import { useAuth } from '../lib/auth'

export default function Home() {
  const p = useProgress()
  const { user } = useAuth()
  const d = parseKey(p.today)
  const year = d.getUTCFullYear()
  const month = d.getUTCMonth()
  const monthPrefix = p.today.slice(0, 7)
  const wonThisMonth = [...p.won].filter((k) => k.startsWith(monthPrefix)).length
  const pastDaysThisMonth = d.getUTCDate()
  const wonCount = p.won.size
  const unlocked = unlockedCharacters(p.characters, wonCount)
  const next = nextUnlock(p.characters, wonCount)
  const doneToday = p.won.has(p.today)
  const game = p.daily?.game

  return (
    <div className="page">
      <Header streak={p.streak} />
      <InstallBanner />
      <UnlockCinematic userId={user?.id} characters={p.characters} wonCount={p.won.size} ready={!p.loading} />
      <main className="stack">
        <div>
          <p className="muted">{formatLong(p.today)}</p>
          <h1 className="title">{doneToday ? 'Défi réussi, bravo !' : 'Prêt pour le défi ?'}</h1>
        </div>

        <section className="hero" aria-labelledby="hero-title">
          <span className="hero__glow" aria-hidden="true" />
          <span className="hero__tag">{doneToday ? 'RÉUSSI · ' : ''}JEU DU JOUR · N°{d.getUTCDate()}</span>
          <div>
            <h2 id="hero-title" className="hero__title">{game?.name ?? '…'}</h2>
            <p className="hero__text">{game?.tagline}</p>
          </div>
          {game && (
            <div className="hero__meta">
              <span><IconClock />{game.scoreLabel}</span>
              {game.requiresCharacter && <span><IconUser />Personnage à choisir</span>}
            </div>
          )}
          {game && (
            <div className="goal goal--hero">
              <IconTarget />
              <span><span className="goal__label">Pour réussir la journée</span>{game.winRule}</span>
            </div>
          )}
          <Link to="/jouer" className="btn btn--light">
            {doneToday ? 'Rejouer' : 'Jouer'} <IconPlay />
          </Link>
        </section>

        <section className="card">
          <div className="card__head">
            <h2 className="card__title">{new Intl.DateTimeFormat('fr-FR', { month: 'long', timeZone: 'UTC' }).format(d).replace(/^./, (c) => c.toUpperCase())}</h2>
            <span className="muted small">{wonThisMonth} / {pastDaysThisMonth} réussis</span>
          </div>
          <MonthCalendar year={year} month={month} today={p.today} won={p.won} played={p.played} />
        </section>

        <section className="card">
          <div className="card__head">
            <h2 className="card__title">Personnages</h2>
            <Link to="/personnages" className="link">Tout voir</Link>
          </div>
          {p.characters.length === 0 ? (
            <p className="muted small">Aucun personnage pour l'instant.</p>
          ) : (
            <>
              <div className="row">
                {unlocked.slice(0, 4).map((c) => <Avatar key={c.id} character={c} />)}
                {next && <span className="avatar avatar--locked" aria-label="Personnage verrouillé"><IconLock /></span>}
              </div>
              {next && (
                <div>
                  <div className="bar"><span style={{ width: `${Math.min(100, (wonCount / next.unlockAfterDays) * 100)}%` }} /></div>
                  <p className="muted small" style={{ marginTop: 8 }}>
                    Plus que <strong className="strong">{next.unlockAfterDays - wonCount} jour{next.unlockAfterDays - wonCount > 1 ? 's' : ''} réussi{next.unlockAfterDays - wonCount > 1 ? 's' : ''}</strong> avant le prochain
                  </p>
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  )
}
