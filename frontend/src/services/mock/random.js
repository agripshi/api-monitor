// Small deterministic pseudo-random generator (mulberry32).
// Same seed => same sequence, so demo data and tests are reproducible.

export function createRandom(seed) {
  let state = seed >>> 0
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const toHex = (value, length) => Math.floor(value).toString(16).padStart(length, '0')

/** RFC 4122 version-4 shaped UUID built from the deterministic generator. */
export function createUuidFactory(random) {
  return function uuid() {
    const part = () => toHex(random() * 0x10000, 4)
    const version = `4${toHex(random() * 0x1000, 3)}`
    const variant = `${toHex(8 + random() * 4, 1)}${toHex(random() * 0x1000, 3)}`
    return `${part()}${part()}-${part()}-${version}-${variant}-${part()}${part()}${part()}`
  }
}
