import { useEffect, useState } from 'react'
import { bannerHidden, hideBanner, isIOS, promptInstall, useInstall } from '../lib/install'

const ShareIcon = () => (
  <svg className="install__glyph" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Partager">
    <path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8" />
  </svg>
)
const PlusIcon = () => (
  <svg className="install__glyph" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <rect x="3.5" y="3.5" width="17" height="17" rx="4" /><path d="M12 8v8M8 12h8" />
  </svg>
)

/** Explications et bouton d'installation, selon l'appareil. */
export function InstallSteps({ onInstalled }: { onInstalled?: () => void }) {
  const { canPrompt, platform } = useInstall()
  const [busy, setBusy] = useState(false)

  if (platform === 'installed') return <p className="muted small">L'app est installée sur cet appareil.</p>

  if (canPrompt) {
    return (
      <button className="btn btn--grad" disabled={busy} onClick={async () => {
        setBusy(true)
        const ok = await promptInstall()
        setBusy(false)
        if (ok) onInstalled?.()
      }}>Installer l'app</button>
    )
  }

  if (platform === 'inapp') {
    return (
      <p className="small">
        Ce lien est ouvert dans une autre application, qui ne permet pas d'installer play. Ouvrez-le dans <strong className="strong">{isIOS() ? 'Safari' : 'Chrome'}</strong> :
        menu <strong className="strong">⋯</strong> puis « Ouvrir dans le navigateur ».
      </p>
    )
  }

  if (platform === 'ios') {
    return (
      <ol className="install__steps">
        <li><span className="install__n">1</span><span>Touchez <strong className="strong">Partager</strong> <ShareIcon /> dans la barre de Safari (sur les iPhone récents, il se trouve dans le menu <strong className="strong">⋯</strong>).</span></li>
        <li><span className="install__n">2</span><span>Choisissez <strong className="strong">« Sur l'écran d'accueil »</strong> <PlusIcon /> (faites défiler la liste si besoin).</span></li>
        <li><span className="install__n">3</span><span>Touchez <strong className="strong">Ajouter</strong> : l'icône play apparaît sur votre écran d'accueil.</span></li>
      </ol>
    )
  }

  if (platform === 'android') {
    return (
      <ol className="install__steps">
        <li><span className="install__n">1</span><span>Ouvrez le menu <strong className="strong">⋮</strong> du navigateur, en haut à droite.</span></li>
        <li><span className="install__n">2</span><span>Choisissez <strong className="strong">« Installer l'application »</strong> ou <strong className="strong">« Ajouter à l'écran d'accueil »</strong>.</span></li>
      </ol>
    )
  }

  return <p className="muted small">Ouvrez play sur votre téléphone pour l'installer sur l'écran d'accueil. Sur ordinateur, Chrome et Edge proposent aussi l'installation depuis la barre d'adresse.</p>
}

/** Bandeau proposé sur l'accueil tant que l'app n'est pas installée. */
export function InstallBanner() {
  const { canPrompt, platform } = useInstall()
  const [hidden, setHidden] = useState(bannerHidden)
  // Sur Android, le navigateur peut mettre quelques secondes à proposer l'installation : on l'attend un peu.
  const [waited, setWaited] = useState(false)
  useEffect(() => { const t = window.setTimeout(() => setWaited(true), 2500); return () => window.clearTimeout(t) }, [])

  const show = !hidden && platform !== 'installed' && (
    canPrompt || platform === 'ios' || platform === 'inapp' || (platform === 'android' && waited)
  )
  if (!show) return null
  const close = (forever: boolean) => { hideBanner(forever); setHidden(true) }

  return (
    <div className="install" role="dialog" aria-labelledby="install-title">
      <div className="install__head">
        <img src={`${import.meta.env.BASE_URL}icons/apple-touch-icon.png`} alt="" className="install__icon" />
        <div>
          <h2 id="install-title" className="install__title">Installer play sur votre téléphone</h2>
          <p className="muted small">Une icône sur l'écran d'accueil, en plein écran, comme une vraie app.</p>
        </div>
        <button className="icon-btn install__x" aria-label="Fermer" onClick={() => close(false)}>✕</button>
      </div>
      <InstallSteps onInstalled={() => close(true)} />
      <div className="install__foot">
        <button className="link" onClick={() => close(false)}>Plus tard</button>
        <button className="link muted" onClick={() => close(true)}>Ne plus afficher</button>
      </div>
    </div>
  )
}
