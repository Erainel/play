import { Suspense, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { IconLeft } from '../components/Icons'
import { saveScore, unlockedCharacters, type Character } from '../lib/data'
import type { GameResult } from '../games/types'
import { getGame } from '../games/registry'
import { seedFromKey } from '../lib/dates'
import { useProgress } from '../lib/useProgress'

type Step = 'pick' | 'play' | 'result'

export default function Play() {
  const p = useProgress()
  const { gameId } = useParams()
  // Entraînement (/essai/:id) : n'importe quel jeu, partie non enregistrée.
  const practice = gameId ? getGame(gameId) : undefined
  const game = practice ?? p.daily?.game
  const seed = practice ? seedFromKey(`${p.today}:${practice.id}`) : p.daily?.seed
  const [step, setStep] = useState<Step | null>(null)
  const [character, setCharacter] = useState<Character | null>(null)
  const [result, setResult] = useState<GameResult | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  if (!game || seed === undefined || p.loading) return <div className="page"><p className="muted center">Chargement…</p></div>

  const available = unlockedCharacters(p.characters, p.won.size)
  const current: Step = step ?? (game.requiresCharacter ? 'pick' : 'play')

  async function finish(r: GameResult) {
    setResult(r)
    setStep('result')
    setSaveError(null)
    if (practice) return
    try {
      await saveScore({ day: p.today, gameId: game!.id, value: r.value, won: r.won, characterId: character?.id ?? null })
      p.reload()
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : String(e))
    }
  }

  function replay() {
    setResult(null)
    setAttempt((a) => a + 1)
    setStep(game!.requiresCharacter ? 'pick' : 'play')
  }

  return (
    <div className="page page--game">
      <header className="header">
        <Link to="/" className="icon-btn" aria-label="Quitter la partie"><IconLeft size={20} /></Link>
        <h1 className="header__title">{game.name}{practice ? ' · essai' : ''}</h1>
        <span style={{ width: 44 }} />
      </header>

      {current === 'pick' && (
        <main className="stack">
          <div>
            <h2 className="title title--sm">Choisissez un personnage</h2>
            <p className="muted">{game.rules}</p>
          </div>
          <ul className="chars">
            {available.map((c) => (
              <li key={c.id}>
                <button className={'chars__item chars__pick' + (character?.id === c.id ? ' is-on' : '')} onClick={() => setCharacter(c)} aria-pressed={character?.id === c.id}>
                  <Avatar character={c} size={72} />
                  <span className="strong small">{c.name}</span>
                </button>
              </li>
            ))}
            <li>
              <button className={'chars__item chars__pick' + (character === null ? ' is-on' : '')} onClick={() => setCharacter(null)} aria-pressed={character === null}>
                <span className="avatar" style={{ width: 72, height: 72 }}><span className="reflexe__bull reflexe__bull--sm" aria-hidden="true" /></span>
                <span className="strong small">Sans personnage</span>
              </button>
            </li>
          </ul>
          <button className="btn btn--grad" onClick={() => setStep('play')}>C'est parti</button>
        </main>
      )}

      {current === 'play' && (
        <main className="stack stack--grow">
          {!game.requiresCharacter && <p className="muted">{game.rules}</p>}
          <Suspense fallback={<p className="muted">Chargement du jeu…</p>}>
            <game.Component key={attempt} seed={seed} character={character} characters={available} onFinish={finish} />
          </Suspense>
        </main>
      )}

      {current === 'result' && result && (
        <main className="stack">
          <section className={'result' + (result.won ? ' is-won' : '')}>
            <span className="hero__tag">{result.won ? 'DÉFI RÉUSSI' : 'PAS CETTE FOIS'}</span>
            <p className="result__score">{game.formatScore(result.value)}</p>
            <p>
              {practice
                ? `Entraînement : ce score n'est pas enregistré. Objectif : ${game.winRule.toLowerCase()}.`
                : result.won ? 'La case du jour est cochée dans votre calendrier.' : `Objectif : ${game.winRule.toLowerCase()}. Vous pouvez réessayer autant de fois que vous voulez.`}
            </p>
          </section>
          {saveError && <p className="error" role="alert">Score non enregistré : {saveError}</p>}
          <button className="btn btn--grad" onClick={replay}>Rejouer</button>
          {practice
            ? <Link to="/profil" className="btn btn--ghost">Autres jeux</Link>
            : <Link to="/classement" className="btn btn--ghost">Voir le classement</Link>}
        </main>
      )}
    </div>
  )
}
