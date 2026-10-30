// Helpers for state kept in the URL query string (shareable filters, spec §7 rule 2).
// Anything read from the URL is untrusted input: always validate and fall back to defaults.

/** Returns `value` if it is one of `allowed`, otherwise `fallback`. */
export function readEnumParam(searchParams, name, allowed, fallback = '') {
  const value = searchParams.get(name)
  return allowed.includes(value) ? value : fallback
}

// Largest page number a Java `int` page parameter can hold (Spring backend, M4).
export const MAX_PAGE_NUMBER = 2_147_483_647

/** Positive integer up to MAX_PAGE_NUMBER (e.g. 1-based page number), otherwise `fallback`. */
export function readPositiveIntParam(searchParams, name, fallback = 1) {
  const value = Number(searchParams.get(name))
  return Number.isInteger(value) && value > 0 && value <= MAX_PAGE_NUMBER ? value : fallback
}

/** Integer limited to `allowed` values (e.g. page sizes), otherwise `fallback`. */
export function readIntOptionParam(searchParams, name, allowed, fallback) {
  const value = Number(searchParams.get(name))
  return allowed.includes(value) ? value : fallback
}

/**
 * Returns a NEW URLSearchParams with `updates` applied (immutable update, like React state).
 * Empty values (null, undefined, '') and values equal to `defaults[name]` remove the
 * parameter, keeping URLs short (/incidents instead of /incidents?size=10).
 */
export function withParams(searchParams, updates, defaults = {}) {
  const next = new URLSearchParams(searchParams)
  for (const [name, value] of Object.entries(updates)) {
    if (value === null || value === undefined || value === '' || value === defaults[name]) {
      next.delete(name)
    } else {
      next.set(name, String(value))
    }
  }
  return next
}
