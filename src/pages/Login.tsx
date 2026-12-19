import { useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'

export default function Login() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [pseudo, setPseudo] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const r = mode === 'in' ? await signIn(pseudo, pin) : await signUp(pseudo, pin)
    setBusy(false)
    if (!r.ok) {
      setError(r.message)
      setPin('')
    }
  }

  return (
    <div className="page page--center">
      <div className="login">
        <div className="login__brand">
          <span className="brand__mark brand__mark--lg"><svg width="28" height="28" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" /></svg></span>
          <h1 className="title">play</h1>
          <p className="muted">Un mini-jeu par jour.</p>
        </div>

        <div className="segmented" role="tablist" aria-label="Connexion ou inscription">
          <button role="tab" aria-selected={mode === 'in'} className={mode === 'in' ? 'is-on' : ''} onClick={() => { setMode('in'); setError(null) }}>Connexion</button>
          <button role="tab" aria-selected={mode === 'up'} className={mode === 'up' ? 'is-on' : ''} onClick={() => { setMode('up'); setError(null) }}>Créer un compte</button>
        </div>

        <form className="card stack-sm" onSubmit={submit}>
          <label className="field">
            <span>Pseudo</span>
            <input value={pseudo} onChange={(e) => setPseudo(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} required minLength={3} maxLength={20} />
          </label>
          <label className="field">
            <span>Code à 6 chiffres</span>
            <input
              className="field__pin"
              type="password"
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
              required
            />
          </label>
          {mode === 'up' && <p className="muted small">Pseudo : 3 à 20 caractères (lettres, chiffres, . _ -). Retenez bien votre code : 3 erreurs bloquent le compte 15 minutes.</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn--grad" disabled={busy || pin.length !== 6 || pseudo.trim().length < 3}>
            {busy ? '…' : mode === 'in' ? 'Se connecter' : 'Créer mon compte'}
          </button>
        </form>
      </div>
    </div>
  )
}
