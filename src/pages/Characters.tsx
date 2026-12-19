import { Header } from '../components/Header'
import { Avatar } from '../components/Avatar'
import { IconLock } from '../components/Icons'
import { useProgress } from '../lib/useProgress'

export default function Characters() {
  const p = useProgress()
  const won = p.won.size
  return (
    <div className="page">
      <Header streak={p.streak} />
      <main className="stack">
        <div>
          <h1 className="title">Personnages</h1>
          <p className="muted">Chaque jour réussi vous rapproche du suivant. {won} jour{won > 1 ? 's' : ''} réussi{won > 1 ? 's' : ''}.</p>
        </div>
        {p.characters.length === 0 && !p.loading && <div className="card"><p className="muted">Aucun personnage n'a encore été ajouté.</p></div>}
        <ul className="chars">
          {p.characters.map((c) => {
            const open = c.unlockAfterDays <= won
            return (
              <li key={c.id} className={'chars__item' + (open ? '' : ' is-locked')}>
                {open ? <Avatar character={c} size={72} /> : <span className="avatar avatar--locked" style={{ width: 72, height: 72 }}><IconLock /></span>}
                <span className="strong small">{open ? c.name : '???'}</span>
                {!open && <span className="muted small">{c.unlockAfterDays - won} jour{c.unlockAfterDays - won > 1 ? 's' : ''}</span>}
              </li>
            )
          })}
        </ul>
      </main>
    </div>
  )
}
