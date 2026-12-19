import { useEffect, useRef, useState } from 'react'

/** Chronomètre affiché (rafraîchi ~10 fois par seconde). */
export function useStopwatch(running: boolean) {
  const start = useRef(0)
  const [ms, setMs] = useState(0)
  useEffect(() => {
    if (!running) return
    start.current = performance.now() - ms
    const id = window.setInterval(() => setMs(performance.now() - start.current), 100)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running])
  const read = () => (running ? performance.now() - start.current : ms)
  return { ms, read }
}
