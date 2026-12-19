import { monthGrid } from '../lib/dates'

interface Props {
  year: number
  month: number
  today: string
  won: Set<string>
  played: Set<string>
}

export function MonthCalendar({ year, month, today, won, played }: Props) {
  const cells = monthGrid(year, month)
  return (
    <div>
      <div className="cal__dow" aria-hidden="true">
        {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <span key={i}>{d}</span>)}
      </div>
      <ol className="cal__grid">
        {cells.map((key, i) => {
          if (!key) return <li key={i} aria-hidden="true" />
          const n = Number(key.slice(8))
          const state = key === today ? (won.has(key) ? 'won is-today' : 'today') : key > today ? 'future' : won.has(key) ? 'won' : played.has(key) ? 'missed' : 'empty'
          const label = `${n}${won.has(key) ? ', réussi' : key === today ? ", aujourd'hui" : played.has(key) ? ', non réussi' : ''}`
          return (
            <li key={key} className={'cal__day ' + state} aria-label={label}>
              <span>{n}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
