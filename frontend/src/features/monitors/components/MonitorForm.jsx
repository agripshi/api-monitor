import { useEffect, useState } from 'react'
import {
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  Input,
  Select,
  Textarea,
} from '../../../components/ui'
import { ApiError } from '../../../services/apiError.js'
import {
  INTERVAL_OPTIONS,
  MONITOR_DEFAULTS,
  MONITOR_LIMITS,
  MONITOR_MODE,
  validateMonitor,
} from '../../../lib/validation.js'
import styles from './MonitorForm.module.css'

const FIELD_ORDER = [
  'name',
  'description',
  'targetUrl',
  'degradedThresholdMs',
  'timeoutMs',
  'intervalSeconds',
]

const FIELD_LABELS = {
  name: 'Name',
  description: 'Description',
  targetUrl: 'Target URL',
  degradedThresholdMs: 'Degraded threshold',
  timeoutMs: 'Timeout',
  intervalSeconds: 'Check interval',
}

/** Monitor DTO -> form state. Inputs always hold strings, so numbers are converted here. */
function toFormValues(monitor) {
  const source = monitor ?? MONITOR_DEFAULTS
  return {
    name: source.name,
    description: source.description ?? '',
    targetUrl: source.targetUrl,
    enabled: source.enabled,
    degradedThresholdMs: String(source.degradedThresholdMs),
    timeoutMs: String(source.timeoutMs),
    intervalSeconds: String(source.intervalSeconds),
  }
}

/** Form state -> request body. `mode` is only sent on create (PATCH rejects it). */
function toPayload(values, isEdit) {
  const payload = {
    name: values.name.trim(),
    description: values.description.trim(),
    targetUrl: values.targetUrl.trim(),
    enabled: values.enabled,
    degradedThresholdMs: Number(values.degradedThresholdMs),
    timeoutMs: Number(values.timeoutMs),
    intervalSeconds: Number(values.intervalSeconds),
  }
  return isEdit ? payload : { ...payload, mode: MONITOR_MODE.SIMULATED }
}

/** Warn on tab close / reload while there are unsaved edits (in-app links are not covered). */
function useUnsavedChangesWarning(isDirty) {
  useEffect(() => {
    if (!isDirty) return undefined
    const handler = (event) => event.preventDefault()
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [isDirty])
}

/**
 * Controlled form for creating and editing a monitor.
 * - Every input value lives in `values` (useState): React is the single source of truth.
 * - Client errors are DERIVED from `values` on each render (no extra state to keep in sync);
 *   they are only shown after the field was blurred or a submit was attempted.
 * - Server errors (`fieldErrors` of a rejected submit) are kept in state so the typed values
 *   survive a failed save; editing a field clears that field's server error.
 * `onSubmit(payload)` is a callback prop: the page decides what saving means (create / patch).
 */
export function MonitorForm({ monitor, submitLabel, onSubmit, onCancel }) {
  const isEdit = Boolean(monitor)
  const [values, setValues] = useState(() => toFormValues(monitor))
  const [touched, setTouched] = useState({})
  const [attempted, setAttempted] = useState(false)
  const [serverErrors, setServerErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [confirmingCancel, setConfirmingCancel] = useState(false)
  const [isSaved, setIsSaved] = useState(false)

  const initial = toFormValues(monitor)
  const isDirty = !isSaved && Object.keys(initial).some((key) => initial[key] !== values[key])
  useUnsavedChangesWarning(isDirty)

  const clientErrors = validateMonitor(toPayload(values, isEdit))
  const visibleError = (field) => {
    if (serverErrors[field]) return serverErrors[field]
    return attempted || touched[field] ? clientErrors[field] : undefined
  }
  const summary = FIELD_ORDER.filter((field) => visibleError(field)).map((field) => ({
    field,
    message: visibleError(field),
  }))

  const setField = (field, value) => {
    setValues((current) => ({ ...current, [field]: value }))
    setServerErrors(({ [field]: _removed, ...rest }) => rest)
  }
  const fieldProps = (field) => ({
    value: values[field],
    error: visibleError(field),
    onChange: (event) => setField(field, event.target.value),
    onBlur: () => setTouched((current) => ({ ...current, [field]: true })),
  })

  const handleSubmit = async (event) => {
    event.preventDefault()
    setAttempted(true)
    setFormError(null)
    if (Object.keys(clientErrors).length > 0) return
    setIsSubmitting(true)
    try {
      await onSubmit(toPayload(values, isEdit))
      setIsSaved(true)
    } catch (error) {
      if (error instanceof ApiError && error.fieldErrors) setServerErrors(error.fieldErrors)
      setFormError(
        error instanceof ApiError && error.status > 0
          ? (error.detail ?? error.title)
          : 'The monitor could not be saved. Check your connection and try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancel = () => (isDirty ? setConfirmingCancel(true) : onCancel())

  return (
    <form noValidate onSubmit={handleSubmit} aria-label={submitLabel}>
      {(summary.length > 0 || formError) && (
        <div role="alert" className={styles.errorBox}>
          <strong>Please fix the following</strong>
          {formError && <p>{formError}</p>}
          {summary.length > 0 && (
            <ul className={styles.summary}>
              {summary.map(({ field, message }) => (
                <li key={field}>
                  {FIELD_LABELS[field]}: {message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <Card title="Monitor" description="Simulated monitor; no outbound network requests are made.">
        <div className={styles.grid}>
          <Input
            label="Name"
            required
            maxLength={MONITOR_LIMITS.name.max}
            {...fieldProps('name')}
          />
          <Input
            label="Target URL"
            type="url"
            required
            hint="Must be an absolute HTTPS URL. It is stored, never contacted."
            {...fieldProps('targetUrl')}
          />
          <Textarea
            label="Description"
            maxLength={MONITOR_LIMITS.description.max}
            {...fieldProps('description')}
          />
          <Select
            label="Mode"
            value={MONITOR_MODE.SIMULATED}
            disabled
            onChange={() => {}}
            options={[{ value: MONITOR_MODE.SIMULATED, label: 'Simulated' }]}
            hint="Real checks are not available in this version."
          />
          <Select
            label="Check interval"
            options={INTERVAL_OPTIONS}
            {...fieldProps('intervalSeconds')}
          />
          <Input
            label="Degraded threshold (ms)"
            type="number"
            inputMode="numeric"
            hint={`${MONITOR_LIMITS.degradedThresholdMs.min}–${MONITOR_LIMITS.degradedThresholdMs.max} ms`}
            {...fieldProps('degradedThresholdMs')}
          />
          <Input
            label="Timeout (ms)"
            type="number"
            inputMode="numeric"
            hint={`${MONITOR_LIMITS.timeoutMs.min}–${MONITOR_LIMITS.timeoutMs.max} ms, not lower than the threshold`}
            {...fieldProps('timeoutMs')}
          />
          <Checkbox
            label="Enabled"
            hint="Disabled monitors are paused and produce no checks."
            checked={values.enabled}
            onChange={(event) => setField('enabled', event.target.checked)}
          />
        </div>
        <div className={styles.actions}>
          <Button variant="secondary" disabled={isSubmitting} onClick={handleCancel}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {submitLabel}
          </Button>
        </div>
      </Card>

      {confirmingCancel && (
        <ConfirmDialog
          title="Discard changes?"
          message="You have unsaved changes. If you leave now they will be lost."
          confirmLabel="Discard changes"
          cancelLabel="Keep editing"
          tone="danger"
          onConfirm={onCancel}
          onCancel={() => setConfirmingCancel(false)}
        />
      )}
    </form>
  )
}
