import { Suspense, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { IconLeft, IconTarget } from '../components/Icons'
import { saveScore, unlockedCharacters, type Character } from '../lib/data'
import type { GameResult } from '../games/types'
import { useProgress } from '../lib/useProgress'
import { UnlockCinematic } from '../components/Unlock'
import { PersonalMessage } from '../components/Message'
import { useAuth } from '../lib/auth'
import { useIsAdmin } from '../lib/admin'
import { getGame } from '../games/registry'
import { seedFromKey } from '../lib/dates'

type Step = 'pick' | 'play' | 'result'

export default function Play() {
  const p = useProgress()
  const { user } = useAuth()
  const admin = useIsAdmin()
  const { gameId } = useParams()
  // Entraînement (/essai/:id), réservé à l'admin : n'importe quel jeu, tous les personnages, partie non enregistrée.
  const practice = gameId !== undefined
  const practiceGame = gameId ? getGame(gameId) : undefined
  const game = practice ? practiceGame : p.daily?.game
  const seed = practice ? (practiceGame ? seedFromKey(`${p.today}:${practiceGame.id}`) : undefined) : p.daily?.seed
  const [step, setStep] = useState<Step | null>(null)
  const [character, setCharacter] = useState<Character | null>(null)
  const [result, setResult] = useState<GameResult | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  if (practice && (admin === false || (admin && !practiceGame))) return <Navigate to="/" replace />
  if (practice && admin === null) return <div className="page"><p className="muted center">Chargement…</p></div>
  if (!game || seed === undefined || p.loading) return <div className="page"><p className="muted center">Chargement…</p></div>

  const available = practice ? p.characters : unlockedCharacters(p.characters, p.won.size)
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

  const goal = (
    <div className={'goal' + (result?.won ? ' is-won' : '')}>
      <IconTarget />
      <span><span className="goal__label">{result?.won ? 'Objectif atteint' : practice ? 'Objectif (entraînement)' : 'Pour réussir la journée'}</span>{game.winRule}</span>
    </div>
  )

  return (
    <div className="page page--game">
      <header className="header">
        <Link to={practice ? '/profil' : '/'} className="icon-btn" aria-label="Quitter la partie"><IconLeft size={20} /></Link>
        <h1 className="header__title">{game.name}{practice ? ' · entraînement' : ''}</h1>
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
          {!practice && <UnlockCinematic userId={user?.id} characters={p.characters} wonCount={p.won.size} ready={!p.loading} />}
          {!practice && <PersonalMessage />}
          <section className={'result' + (result.won ? ' is-won' : '')}>
            <span className="hero__tag">{practice ? 'ENTRAÎNEMENT' : result.won ? 'DÉFI RÉUSSI' : 'PAS CETTE FOIS'}</span>
            <p className="result__score">{game.formatScore(result.value)}</p>
            <p>
              {practice
                ? `Score non enregistré : ${result.won ? 'objectif atteint' : 'objectif non atteint'}.`
                : result.won ? 'La case du jour est cochée dans votre calendrier.' : "Ce n'est pas encore suffisant pour réussir la journée. Vous pouvez réessayer autant de fois que vous voulez."}
            </p>
          </section>
          {goal}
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
