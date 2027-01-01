import { useEffect, useState } from 'react'
import { fetchPendingMessage, markMessageSeen } from '../lib/data'

/** Message personnel, affiché une seule fois par-dessus le résultat, peu après la fin de la partie. */
export function PersonalMessage() {
  const [msg, setMsg] = useState<{ id: number; body: string } | null>(null)
  useEffect(() => {
    let alive = true
    const timer = window.setTimeout(() => {
      fetchPendingMessage().then((m) => { if (alive && m) setMsg(m) }).catch(() => {})
    }, 1500)
    return () => { alive = false; window.clearTimeout(timer) }
  }, [])
  if (!msg) return null
  const close = () => { markMessageSeen(msg.id).catch(() => {}); setMsg(null) }
  return (
    <div className="unlock" role="dialog" aria-modal="true" aria-labelledby="message-body">
      <div className="unlock__rays" aria-hidden="true" />
      <div className="unlock__stage">
        <p className="unlock__kicker">Un message rien que pour vous</p>
        <h2 id="message-body" className="unlock__name message__body">{msg.body}</h2>
        <button className="btn btn--grad unlock__btn" onClick={close} autoFocus>Fermer</button>
      </div>
    </div>
  )
}
