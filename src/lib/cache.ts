export function isFresh(fetchedAt: number, now: number, ttlMs: number): boolean {
  if (!Number.isFinite(fetchedAt) || fetchedAt <= 0) return false
  const age = now - fetchedAt
  return age >= 0 && age < ttlMs
}

export function isStale(fetchedAt: number, now: number, ttlMs: number): boolean {
  return !isFresh(fetchedAt, now, ttlMs)
}
