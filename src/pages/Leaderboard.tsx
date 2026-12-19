import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { IconCrown, IconLeft, IconRight } from '../components/Icons'
import { initials } from '../components/Avatar'
import { useAuth } from '../lib/auth'
import { addDays, formatLong, todayKey } from '../lib/dates'
import { IS_LOCAL } from '../lib/config'
import { fetchDailyGame, fetchLeaderboard, type DailyGame, type LeaderRow } from '../lib/data'

export default function Leaderboard() {
  const today = todayKey()
  const [day, setDay] = useState(today)
  const [rows, setRows] = useState<LeaderRow[] | null>(null)
  const [daily, setDaily] = useState<DailyGame | null>(null)
  const { user } = useAuth()
  const me = user?.id

  useEffect(() => {
    let alive = true
    setRows(null)
    fetchDailyGame(day).then(async (g) => {
      const r = await fetchLeaderboard(day, g.game.id)
      if (alive) { setRows(r); setDaily(g) }
    })
    return () => { alive = false }
  }, [day])

  const game = daily?.game
  const fmt = (v: number) => (game ? game.formatScore(v) : String(v))
  const podium = rows?.slice(0, 3) ?? []
  const rest = rows?.slice(3) ?? []
  const order = [podium[1], podium[0], podium[2]]

  return (
    <div className="page">
      <header className="header">
        <Link to="/" className="icon-btn" aria-label="Retour à l'accueil"><IconLeft size={20} /></Link>
        <h1 className="header__title">Classement du jour</h1>
        <span style={{ width: 44 }} />
      </header>
      <main className="stack">
        <div className="daypicker">
          <button className="icon-btn icon-btn--flat" onClick={() => setDay(addDays(day, -1))} aria-label="Jour précédent"><IconLeft /></button>
          <div style={{ textAlign: 'center' }}>
            <div className="strong">{formatLong(day)}</div>
            <div className="muted small">{game ? `${game.name} · ${game.scoreLabel.toLowerCase()}` : '…'}</div>
          </div>
          <button className="icon-btn icon-btn--flat" onClick={() => setDay(addDays(day, 1))} disabled={day >= today} aria-label="Jour suivant"><IconRight /></button>
        </div>

        {rows === null ? (
          <p className="muted center">Chargement…</p>
        ) : rows.length === 0 ? (
          <div className="card center"><p className="muted">Personne n'a encore joué ce jour-là.</p></div>
        ) : (
          <>
            <div className="podium">
              {order.map((r, i) =>
                r ? (
                  <div key={r.userId} className={'podium__col' + (r.rank === 1 ? ' is-first' : '')}>
                    {r.rank === 1 && <span className="podium__crown"><IconCrown /></span>}
                    <span className="podium__avatar"><span>{initials(r.pseudo)}</span></span>
                    <span className="small strong">{r.pseudo}</span>
                    <div className="podium__block"><span className="podium__rank">{r.rank}</span><span className="small">{fmt(r.value)}</span></div>
                  </div>
                ) : <div key={i} />,
              )}
            </div>
            <ol className="ranks">
              {rest.map((r) => (
                <li key={r.userId} className={'ranks__row' + (r.userId === me ? ' is-me' : '')}>
                  <span className="ranks__n">{r.rank}</span>
                  <span className="ranks__av">{initials(r.pseudo)}</span>
                  <span className="ranks__name">{r.pseudo}{r.userId === me ? ' · vous' : ''}</span>
                  <span className="ranks__score">{fmt(r.value)}</span>
                </li>
              ))}
            </ol>
          </>
        )}
        {IS_LOCAL && <p className="muted small center">Mode local : classement des comptes créés sur cet appareil.</p>}
        {day === today && <Link to="/jouer" className="btn btn--grad">Rejouer pour améliorer</Link>}
      </main>
    </div>
  )
}
