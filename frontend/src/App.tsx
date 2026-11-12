import { FormEvent, useState } from 'react'
import './App.css'

type Urgency = 'Routine' | 'Urgent'

type Referral = {
  referral_id: string
  patient_id: string
  patient_name: string
  referring_provider: string
  requested_specialist: string
  reason: string
  urgency: Urgency
  supporting_details: string | null
  workflow_status: string
  received_at: string
  notification_status: 'sent' | 'fallback'
  notification_message: string
}

type ReferralForm = {
  patientId: string
  patientName: string
  referringProvider: string
  requestedSpecialist: string
  reason: string
  urgency: Urgency
  supportingDetails: string
}

type ApiError = {
  detail?: string | Array<{ loc?: Array<string | number>; msg?: string }>
}

const EMPTY_FORM: ReferralForm = {
  patientId: '',
  patientName: '',
  referringProvider: '',
  requestedSpecialist: '',
  reason: '',
  urgency: 'Routine',
  supportingDetails: '',
}

const FIELD_LABELS: Record<string, string> = {
  patient_id: 'Patient ID',
  patient_name: 'Patient name',
  referring_provider: 'Referring provider',
  requested_specialist: 'Requested specialist',
  reason: 'Reason for referral',
  urgency: 'Urgency',
  supporting_details: 'Supporting details',
}

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

async function errorMessage(response: Response): Promise<string> {
  const fallback = `Unable to submit the referral (status ${response.status}).`

  try {
    const body = (await response.json()) as ApiError
    if (typeof body.detail === 'string') {
      return body.detail
    }
    if (Array.isArray(body.detail)) {
      return body.detail
        .map((item) => {
          const field = String(item.loc?.at(-1) ?? '')
          const label = FIELD_LABELS[field]
          return label ? `${label}: ${item.msg ?? 'Invalid value'}` : item.msg
        })
        .filter(Boolean)
        .join(' ')
    }
  } catch {
    return fallback
  }

  return fallback
}

export default function App() {
  const [form, setForm] = useState<ReferralForm>(EMPTY_FORM)
  const [savedReferral, setSavedReferral] = useState<Referral | null>(null)
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  function updateField<Key extends keyof ReferralForm>(
    field: Key,
    value: ReferralForm[Key],
  ) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function createReferral(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitError('')
    setSavedReferral(null)
    setIsSubmitting(true)

    try {
      const response = await fetch(`${API_URL}/api/referrals`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id: form.patientId,
          patient_name: form.patientName,
          referring_provider: form.referringProvider,
          requested_specialist: form.requestedSpecialist,
          reason: form.reason,
          urgency: form.urgency,
          supporting_details: form.supportingDetails || null,
        }),
      })

      if (!response.ok) {
        throw new Error(await errorMessage(response))
      }

      setSavedReferral((await response.json()) as Referral)
      setForm(EMPTY_FORM)
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Unable to submit the referral. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="#top" aria-label="CommunityCare home">
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
          </span>
          <span>CommunityCare</span>
        </a>
        <div className="staff-badge">
          <span className="staff-dot" aria-hidden="true" />
          Staff workspace
        </div>
      </header>

      <main id="top" className="page-shell">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <span>Referrals</span>
          <span aria-hidden="true">/</span>
          <strong>New referral</strong>
        </nav>

        <section className="page-intro">
          <div>
            <p className="eyebrow">Referral intake</p>
            <h1>Enter a new referral</h1>
            <p>
              Add the information received from the patient or referring
              provider. The referral will begin in <strong>Received</strong>.
            </p>
          </div>
          <div className="privacy-note">
            <span aria-hidden="true">◆</span>
            Use synthetic patient information only
          </div>
        </section>

        <div className="workspace">
          <form className="referral-form" onSubmit={createReferral}>
            <section className="form-section" aria-labelledby="patient-heading">
              <div className="section-heading">
                <span className="section-number">1</span>
                <div>
                  <h2 id="patient-heading">Patient &amp; provider</h2>
                  <p>Identify the synthetic patient and referral source.</p>
                </div>
              </div>

              <div className="field-grid">
                <div className="field">
                  <label htmlFor="patient-name">
                    Synthetic patient name <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="patient-name"
                    name="patientName"
                    maxLength={150}
                    onChange={(event) =>
                      updateField('patientName', event.target.value)
                    }
                    placeholder="e.g. Avery Morgan"
                    required
                    value={form.patientName}
                  />
                  <small>Do not enter a real patient name.</small>
                </div>

                <div className="field">
                  <label htmlFor="patient-id">
                    Patient ID <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="patient-id"
                    name="patientId"
                    maxLength={40}
                    onChange={(event) => updateField('patientId', event.target.value)}
                    placeholder="e.g. SYN-1042"
                    required
                    value={form.patientId}
                  />
                  <small>Do not enter a real patient identifier.</small>
                </div>

                <div className="field">
                  <label htmlFor="referring-provider">
                    Referring provider <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="referring-provider"
                    name="referringProvider"
                    maxLength={150}
                    onChange={(event) =>
                      updateField('referringProvider', event.target.value)
                    }
                    placeholder="e.g. Dr. Morgan Lee"
                    required
                    value={form.referringProvider}
                  />
                </div>
              </div>
            </section>

            <section className="form-section" aria-labelledby="care-heading">
              <div className="section-heading">
                <span className="section-number">2</span>
                <div>
                  <h2 id="care-heading">Care request</h2>
                  <p>Record where the referral is going and why.</p>
                </div>
              </div>

              <div className="field-grid">
                <div className="field">
                  <label htmlFor="requested-specialist">
                    Requested specialist <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="requested-specialist"
                    name="requestedSpecialist"
                    maxLength={150}
                    onChange={(event) =>
                      updateField('requestedSpecialist', event.target.value)
                    }
                    placeholder="e.g. Cardiology"
                    required
                    value={form.requestedSpecialist}
                  />
                </div>

                <fieldset className="field urgency-field">
                  <legend>
                    Urgency <span aria-hidden="true">*</span>
                  </legend>
                  <div className="segmented-control">
                    {(['Routine', 'Urgent'] as const).map((urgency) => (
                      <label key={urgency}>
                        <input
                          checked={form.urgency === urgency}
                          name="urgency"
                          onChange={() => updateField('urgency', urgency)}
                          type="radio"
                          value={urgency}
                        />
                        <span>{urgency}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="field field-wide">
                  <label htmlFor="reason">
                    Reason for referral <span aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="reason"
                    name="reason"
                    maxLength={2000}
                    onChange={(event) => updateField('reason', event.target.value)}
                    placeholder="Briefly describe the reason for this referral"
                    required
                    rows={4}
                    value={form.reason}
                  />
                </div>

                <div className="field field-wide">
                  <label htmlFor="supporting-details">
                    Supporting details <span className="optional">Optional</span>
                  </label>
                  <textarea
                    id="supporting-details"
                    name="supportingDetails"
                    maxLength={5000}
                    onChange={(event) =>
                      updateField('supportingDetails', event.target.value)
                    }
                    placeholder="List supporting documents or other relevant intake details"
                    rows={3}
                    value={form.supportingDetails}
                  />
                </div>
              </div>
            </section>

            <div className="form-actions">
              <p>
                <span aria-hidden="true">*</span> Required fields
              </p>
              <button disabled={isSubmitting} type="submit">
                {isSubmitting ? 'Submitting…' : 'Submit referral'}
                {!isSubmitting && <span aria-hidden="true">→</span>}
              </button>
            </div>

            {submitError && (
              <div className="alert alert-error" role="alert">
                <strong>Referral not submitted</strong>
                <span>{submitError}</span>
              </div>
            )}
          </form>

          <aside aria-label="Referral submission status">
            {savedReferral ? (
              <section className="confirmation" aria-live="polite">
                <div className="success-icon" aria-hidden="true">
                  ✓
                </div>
                <p className="eyebrow">Successfully submitted</p>
                <h2>Referral received</h2>
                <p className="confirmation-copy">
                  The referral is saved and ready for coordinator review.
                </p>
                <div
                  className={`notification-outcome notification-${savedReferral.notification_status}`}
                  role={
                    savedReferral.notification_status === 'fallback'
                      ? 'alert'
                      : 'status'
                  }
                >
                  <strong>
                    {savedReferral.notification_status === 'sent'
                      ? 'Discord notified'
                      : 'Notification fallback'}
                  </strong>
                  <span>{savedReferral.notification_message}</span>
                </div>
                <dl>
                  <div>
                    <dt>Referral ID</dt>
                    <dd>{savedReferral.referral_id}</dd>
                  </div>
                  <div>
                    <dt>Status</dt>
                    <dd>
                      <span className="status-dot" aria-hidden="true" />
                      {savedReferral.workflow_status}
                    </dd>
                  </div>
                  <div>
                    <dt>Patient name</dt>
                    <dd>{savedReferral.patient_name}</dd>
                  </div>
                  <div>
                    <dt>Patient ID</dt>
                    <dd>{savedReferral.patient_id}</dd>
                  </div>
                  <div>
                    <dt>Received</dt>
                    <dd>
                      {new Date(savedReferral.received_at).toLocaleString([], {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </dd>
                  </div>
                </dl>
                <button
                  className="secondary-button"
                  onClick={() => setSavedReferral(null)}
                  type="button"
                >
                  Enter another referral
                </button>
              </section>
            ) : (
              <section className="progress-card">
                <p className="eyebrow">What happens next</p>
                <h2>One shared starting point</h2>
                <ol>
                  <li>
                    <span>1</span>
                    <div>
                      <strong>Referral is recorded</strong>
                      <p>A unique referral ID is assigned.</p>
                    </div>
                  </li>
                  <li>
                    <span>2</span>
                    <div>
                      <strong>Status begins as Received</strong>
                      <p>Staff can confirm it entered the workflow.</p>
                    </div>
                  </li>
                  <li>
                    <span>3</span>
                    <div>
                      <strong>Coordinator reviews intake</strong>
                      <p>The referral can move to its next step.</p>
                    </div>
                  </li>
                </ol>
              </section>
            )}
          </aside>
        </div>
      </main>
    </div>
  )
}
