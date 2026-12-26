import { useEffect, useState } from 'react'

export function useNow(mode: 'second' | 'minute' = 'minute'): Date {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const tick = () => {
      const current = new Date()
      setNow(current)
      const delay =
        mode === 'second'
          ? 1000 - current.getMilliseconds()
          : (60 - current.getSeconds()) * 1000 - current.getMilliseconds() + 40
      timer = setTimeout(tick, Math.max(250, delay))
    }
    tick()
    return () => {
      if (timer !== undefined) clearTimeout(timer)
    }
  }, [mode])

  return now
}
