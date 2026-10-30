// Monitor validation rules (docs/API_CONTRACT.md §3.1). Pure functions, no React.
// The form uses them for instant feedback and the mock adapter reuses them to behave like the
// backend, which must always re-validate: client checks are a convenience, never a guarantee.

export const MONITOR_MODE = Object.freeze({ SIMULATED: 'SIMULATED' })

export const INTERVAL_OPTIONS = [
  { value: 60, label: '1 minute' },
  { value: 300, label: '5 minutes' },
  { value: 600, label: '10 minutes' },
  { value: 900, label: '15 minutes' },
]

export const MONITOR_DEFAULTS = Object.freeze({
  name: '',
  description: '',
  targetUrl: '',
  mode: MONITOR_MODE.SIMULATED,
  enabled: true,
  degradedThresholdMs: 800,
  timeoutMs: 3000,
  intervalSeconds: 300,
})

export const MONITOR_LIMITS = Object.freeze({
  name: { min: 3, max: 100 },
  description: { max: 500 },
  targetUrl: { max: 2048 },
  degradedThresholdMs: { min: 100, max: 10_000 },
  timeoutMs: { min: 500, max: 15_000 },
})

/** Fields accepted by POST (all) and PATCH (all but `mode`). Anything else is rejected. */
export const MONITOR_CREATE_FIELDS = Object.keys(MONITOR_DEFAULTS)
export const MONITOR_PATCH_FIELDS = MONITOR_CREATE_FIELDS.filter((field) => field !== 'mode')

/** Accepts numbers and numeric strings (form inputs), returns NaN for anything else. */
function toInteger(value) {
  if (typeof value === 'number') return value
  if (typeof value === 'string' && value.trim() !== '') return Number(value)
  return Number.NaN
}

function validateTargetUrl(value) {
  const message = 'Target URL must be an absolute HTTPS URL.'
  if (typeof value !== 'string' || value.trim() === '') return message
  if (value.trim().length > MONITOR_LIMITS.targetUrl.max) {
    return `Target URL must be at most ${MONITOR_LIMITS.targetUrl.max} characters.`
  }
  let url
  try {
    url = new URL(value.trim())
  } catch {
    return message
  }
  if (url.protocol !== 'https:' || !url.hostname) return message
  // Credentials in a URL would be stored and displayed: never accept them.
  if (url.username || url.password) return 'Target URL must not contain credentials.'
  return null
}

function validateInteger(value, { label, min, max }) {
  const number = toInteger(value)
  if (!Number.isInteger(number) || number < min || number > max) {
    return `${label} must be a whole number between ${min} and ${max}.`
  }
  return null
}

/**
 * Validates the editable fields present in `values` and returns `{ field: message }`
 * (an empty object when valid). Missing fields are skipped, so PATCH payloads can be partial;
 * the create form always supplies every field.
 */
export function validateMonitor(values) {
  const errors = {}
  const has = (field) => Object.hasOwn(values, field)

  if (has('name')) {
    const length = String(values.name ?? '').trim().length
    const { min, max } = MONITOR_LIMITS.name
    if (length < min || length > max) {
      errors.name = `Name must contain between ${min} and ${max} characters.`
    }
  }

  if (has('description') && values.description) {
    if (String(values.description).trim().length > MONITOR_LIMITS.description.max) {
      errors.description = `Description must be at most ${MONITOR_LIMITS.description.max} characters.`
    }
  }

  if (has('targetUrl')) {
    const message = validateTargetUrl(values.targetUrl)
    if (message) errors.targetUrl = message
  }

  if (has('degradedThresholdMs')) {
    const message = validateInteger(values.degradedThresholdMs, {
      label: 'Degraded threshold',
      ...MONITOR_LIMITS.degradedThresholdMs,
    })
    if (message) errors.degradedThresholdMs = message
  }

  if (has('timeoutMs')) {
    const message = validateInteger(values.timeoutMs, {
      label: 'Timeout',
      ...MONITOR_LIMITS.timeoutMs,
    })
    if (message) errors.timeoutMs = message
  }

  // Cross-field rule: only meaningful when both numbers are individually valid.
  if (
    has('degradedThresholdMs') &&
    has('timeoutMs') &&
    !errors.degradedThresholdMs &&
    !errors.timeoutMs
  ) {
    if (toInteger(values.timeoutMs) < toInteger(values.degradedThresholdMs)) {
      errors.timeoutMs = 'Timeout must be greater than or equal to the degraded threshold.'
    }
  }

  if (has('intervalSeconds')) {
    const allowed = INTERVAL_OPTIONS.map((option) => option.value)
    if (!allowed.includes(toInteger(values.intervalSeconds))) {
      errors.intervalSeconds = `Check interval must be one of: ${allowed.join(', ')} seconds.`
    }
  }

  if (has('enabled') && typeof values.enabled !== 'boolean') {
    errors.enabled = 'Enabled must be true or false.'
  }

  return errors
}
