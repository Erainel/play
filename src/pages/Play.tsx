import { Suspense, useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { IconLeft, IconTarget } from '../components/Icons'
import { saveScore, unlockedCharacters, type Character } from '../lib/data'
import type { GameResult } from '../games/types'
import { useProgress } from '../lib/useProgress'
import { UnlockCinematic } from '../components/Unlock'
import { useAuth } from '../lib/auth'

type Step = 'pick' | 'play' | 'result'

export default function Play() {
  const p = useProgress()
  const { user } = useAuth()
  const game = p.daily?.game
  const seed = p.daily?.seed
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

  const goal = (
    <div className={'goal' + (result?.won ? ' is-won' : '')}>
      <IconTarget />
      <span><span className="goal__label">{result?.won ? 'Objectif atteint' : 'Pour réussir la journée'}</span>{game.winRule}</span>
    </div>
  )

  return (
    <div className="page page--game">
      <header className="header">
        <Link to="/" className="icon-btn" aria-label="Quitter la partie"><IconLeft size={20} /></Link>
        <h1 className="header__title">{game.name}</h1>
        <span style={{ width: 44 }} />
      </header>

      {current === 'pick' && (
        <main className="stack">
          <div>
            <h2 className="title title--sm">Choisissez un personnage</h2>
            <p className="muted">{game.rules}</p>
          </div>
          {goal}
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
          {goal}
          <Suspense fallback={<p className="muted">Chargement du jeu…</p>}>
            <game.Component key={attempt} seed={seed} character={character} characters={available} onFinish={finish} />
          </Suspense>
        </main>
      )}

      {current === 'result' && result && (
        <main className="stack">
          <UnlockCinematic userId={user?.id} characters={p.characters} wonCount={p.won.size} ready={!p.loading} />
          <section className={'result' + (result.won ? ' is-won' : '')}>
            <span className="hero__tag">{result.won ? 'DÉFI RÉUSSI' : 'PAS CETTE FOIS'}</span>
            <p className="result__score">{game.formatScore(result.value)}</p>
            <p>
              {result.won ? 'La case du jour est cochée dans votre calendrier.' : "Ce n'est pas encore suffisant pour réussir la journée. Vous pouvez réessayer autant de fois que vous voulez."}
            </p>
          </section>
          {goal}
          {saveError && <p className="error" role="alert">Score non enregistré : {saveError}</p>}
          <button className="btn btn--grad" onClick={replay}>Rejouer</button>
          <Link to="/classement" className="btn btn--ghost">Voir le classement</Link>
        </main>
      )}
    </div>
  )
}
