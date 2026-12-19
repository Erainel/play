import { useCallback, useEffect, useState } from 'react'
import { addDays, todayKey } from './dates'
import { fetchCharacters, fetchDailyGame, fetchMyPlayedDays, fetchMyWonDays, type Character, type DailyGame } from './data'

export interface Progress {
  today: string
  daily: DailyGame | null
  won: Set<string>
  played: Set<string>
  characters: Character[]
  streak: number
  loading: boolean
  reload: () => void
}

export function computeStreak(won: Set<string>, today: string) {
  let day = won.has(today) ? today : addDays(today, -1)
  let n = 0
  while (won.has(day)) {
    n++
    day = addDays(day, -1)
  }
  return n
}

export function useProgress(): Progress {
  const today = todayKey()
  const [state, setState] = useState<Omit<Progress, 'reload' | 'today' | 'streak'>>({
    daily: null, won: new Set(), played: new Set(), characters: [], loading: true,
  })
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let alive = true
    Promise.all([fetchDailyGame(today), fetchMyWonDays(), fetchMyPlayedDays(), fetchCharacters()]).then(([daily, won, played, characters]) => {
      if (alive) setState({ daily, won, played, characters, loading: false })
    })
    return () => { alive = false }
  }, [today, tick])

  const reload = useCallback(() => setTick((t) => t + 1), [])
  return { ...state, today, streak: computeStreak(state.won, today), reload }
}
