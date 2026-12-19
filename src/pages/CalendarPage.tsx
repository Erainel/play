import { useState } from 'react'
import { Header } from '../components/Header'
import { MonthCalendar } from '../components/MonthCalendar'
import { IconLeft, IconRight } from '../components/Icons'
import { monthLabel, parseKey } from '../lib/dates'
import { useProgress } from '../lib/useProgress'

export default function CalendarPage() {
  const p = useProgress()
  const t = parseKey(p.today)
  const [ym, setYm] = useState({ y: t.getUTCFullYear(), m: t.getUTCMonth() })
  const isCurrent = ym.y === t.getUTCFullYear() && ym.m === t.getUTCMonth()
  const shift = (delta: number) => {
    const d = new Date(Date.UTC(ym.y, ym.m + delta, 1))
    setYm({ y: d.getUTCFullYear(), m: d.getUTCMonth() })
  }
  const prefix = `${ym.y}-${String(ym.m + 1).padStart(2, '0')}`
  const wonInMonth = [...p.won].filter((k) => k.startsWith(prefix)).length

  return (
    <div className="page">
      <Header streak={p.streak} />
      <main className="stack">
        <h1 className="title">Calendrier</h1>
        <div className="stats">
          <div className="stat"><span className="stat__n">{p.won.size}</span><span className="muted small">jours réussis</span></div>
          <div className="stat"><span className="stat__n">{p.streak}</span><span className="muted small">série en cours</span></div>
        </div>
        <section className="card">
          <div className="card__head">
            <button className="icon-btn" onClick={() => shift(-1)} aria-label="Mois précédent"><IconLeft /></button>
            <div style={{ textAlign: 'center' }}>
              <h2 className="card__title">{monthLabel(ym.y, ym.m)}</h2>
              <span className="muted small">{wonInMonth} réussi{wonInMonth > 1 ? 's' : ''}</span>
            </div>
            <button className="icon-btn" onClick={() => shift(1)} disabled={isCurrent} aria-label="Mois suivant"><IconRight /></button>
          </div>
          <MonthCalendar year={ym.y} month={ym.m} today={p.today} won={p.won} played={p.played} />
          <div className="legend">
            <span><i className="legend__dot won" />Réussi</span>
            <span><i className="legend__dot missed" />Non réussi</span>
            <span><i className="legend__dot today" />Aujourd'hui</span>
          </div>
        </section>
      </main>
    </div>
  )
}
