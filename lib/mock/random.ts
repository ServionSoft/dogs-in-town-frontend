/** Deterministic PRNG so mock data is identical across server and client renders. */
export function createRandom(seed: number) {
  let state = seed >>> 0

  function next() {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  function int(min: number, max: number) {
    return Math.floor(next() * (max - min + 1)) + min
  }

  function pick<T>(items: readonly T[]): T {
    return items[Math.floor(next() * items.length)]
  }

  function chance(probability: number) {
    return next() < probability
  }

  function weighted<T>(entries: readonly (readonly [T, number])[]): T {
    const total = entries.reduce((sum, [, weight]) => sum + weight, 0)
    let roll = next() * total
    for (const [value, weight] of entries) {
      roll -= weight
      if (roll <= 0) return value
    }
    return entries[entries.length - 1][0]
  }

  function sample<T>(items: readonly T[], count: number): T[] {
    const pool = [...items]
    const result: T[] = []
    while (result.length < count && pool.length > 0) {
      result.push(pool.splice(Math.floor(next() * pool.length), 1)[0])
    }
    return result
  }

  function digits(length: number) {
    return Array.from({ length }, () => int(0, 9)).join("")
  }

  return { next, int, pick, chance, weighted, sample, digits }
}

export type Random = ReturnType<typeof createRandom>
