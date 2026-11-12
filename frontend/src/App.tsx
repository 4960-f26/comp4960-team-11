import { FormEvent, ReactNode, useState } from 'react'
import './App.css'

type Urgency = 'Routine' | 'Urgent'
type WorkflowStatus =
  | 'Received'
  | 'Awaiting Authorization'
  | 'Closed Complete'
  | 'Duplicate Review'
  | 'Needs Information'
  | 'Ready to Schedule'
  | 'Scheduled'

type Referral = {
  referral_id: string
  received_at: string
  site: string
  source_channel: string
  patient_id: string
  payer: string
  plan: string
  service_line: string
  urgency: Urgency
  referring_provider_id: string
  referral_order_present_at_intake: boolean
  clinical_notes_complete_at_intake: boolean
  member_id_present_at_intake: boolean
  authorization_required: boolean
  authorization_status: string
  missing_information_at_intake: boolean
  suspected_duplicate_at_intake: boolean
  any_intake_issue_at_intake: boolean
  initial_issue_category: string
  workflow_status: WorkflowStatus
  assigned_coordinator: string | null
  last_follow_up_date: string | null
  days_open: number
  next_action: string | null
  ready_date: string | null
  days_to_ready: number | null
  possible_match_referral_id: string | null
  notification_status: 'sent' | 'fallback'
  notification_message: string
}

type ReferralForm = {
  referralId: string
  receivedAt: string
  site: string
  sourceChannel: string
  patientId: string
  payer: string
  plan: string
  serviceLine: string
  urgency: Urgency
  referringProviderId: string
  referralOrderPresentAtIntake: boolean
  clinicalNotesCompleteAtIntake: boolean
  memberIdPresentAtIntake: boolean
  authorizationRequired: boolean
  authorizationStatus: string
  missingInformationAtIntake: boolean
  suspectedDuplicateAtIntake: boolean
  anyIntakeIssueAtIntake: boolean
  initialIssueCategory: string
  workflowStatus: WorkflowStatus
  assignedCoordinator: string
  lastFollowUpDate: string
  daysOpen: string
  nextAction: string
  readyDate: string
  daysToReady: string
  possibleMatchReferralId: string
}

type ApiError = {
  detail?: string | Array<{ loc?: Array<string | number>; msg?: string }>
}

const EMPTY_FORM: ReferralForm = {
  referralId: '',
  receivedAt: '',
  site: '',
  sourceChannel: '',
  patientId: '',
  payer: '',
  plan: '',
  serviceLine: '',
  urgency: 'Routine',
  referringProviderId: '',
  referralOrderPresentAtIntake: true,
  clinicalNotesCompleteAtIntake: true,
  memberIdPresentAtIntake: true,
  authorizationRequired: false,
  authorizationStatus: 'Not Required',
  missingInformationAtIntake: false,
  suspectedDuplicateAtIntake: false,
  anyIntakeIssueAtIntake: false,
  initialIssueCategory: 'No issue',
  workflowStatus: 'Received',
  assignedCoordinator: '',
  lastFollowUpDate: '',
  daysOpen: '0',
  nextAction: '',
  readyDate: '',
  daysToReady: '',
  possibleMatchReferralId: '',
}

const FIELD_LABELS: Record<string, string> = {
  referral_id: 'Referral ID',
  received_at: 'Received at',
  site: 'Site',
  source_channel: 'Source channel',
  patient_id: 'Patient ID',
  payer: 'Payer',
  plan: 'Plan',
  service_line: 'Service line',
  urgency: 'Urgency',
  referring_provider_id: 'Referring provider ID',
  referral_order_present_at_intake: 'Referral/order present at intake',
  clinical_notes_complete_at_intake: 'Clinical notes complete at intake',
  member_id_present_at_intake: 'Member ID present at intake',
  authorization_required: 'Authorization required',
  authorization_status: 'Authorization status',
  missing_information_at_intake: 'Missing information at intake',
  suspected_duplicate_at_intake: 'Suspected duplicate at intake',
  any_intake_issue_at_intake: 'Any intake issue at intake',
  initial_issue_category: 'Initial issue category',
  workflow_status: 'Workflow status',
  assigned_coordinator: 'Assigned coordinator',
  last_follow_up_date: 'Last follow-up date',
  days_open: 'Days open',
  next_action: 'Next action',
  ready_date: 'Ready date',
  days_to_ready: 'Days to ready',
  possible_match_referral_id: 'Possible match referral ID',
}

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

async function errorMessage(response: Response): Promise<string> {
  const fallback = `Unable to submit the referral (status ${response.status}).`

  try {
    const body = (await response.json()) as ApiError
    if (typeof body.detail === 'string') return body.detail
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

type FieldProps = {
  children?: ReactNode
  label: string
  name: string
  onChange: (value: string) => void
  optional?: boolean
  required?: boolean
  type?: string
  value: string
}

function Field({
  children,
  label,
  name,
  onChange,
  optional = false,
  required = false,
  type = 'text',
  value,
}: FieldProps) {
  return (
    <div className="field">
      <label htmlFor={name}>
        {label}{' '}
        {required && <span aria-hidden="true">*</span>}
        {optional && <span className="optional">Optional</span>}
      </label>
      {children ?? (
        <input
          id={name}
          name={name}
          onChange={(event) => onChange(event.target.value)}
          required={required}
          type={type}
          value={value}
        />
      )}
    </div>
  )
}

type BooleanFieldProps = {
  label: string
  name: string
  onChange: (value: boolean) => void
  value: boolean
}

function BooleanField({ label, name, onChange, value }: BooleanFieldProps) {
  return (
    <div className="field">
      <label htmlFor={name}>
        {label} <span aria-hidden="true">*</span>
      </label>
      <select
        id={name}
        name={name}
        onChange={(event) => onChange(event.target.value === 'true')}
        value={String(value)}
      >
        <option value="true">Yes</option>
        <option value="false">No</option>
      </select>
    </div>
  )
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
          referral_id: form.referralId,
          received_at: new Date(form.receivedAt).toISOString(),
          site: form.site,
          source_channel: form.sourceChannel,
          patient_id: form.patientId,
          payer: form.payer,
          plan: form.plan,
          service_line: form.serviceLine,
          urgency: form.urgency,
          referring_provider_id: form.referringProviderId,
          referral_order_present_at_intake:
            form.referralOrderPresentAtIntake,
          clinical_notes_complete_at_intake:
            form.clinicalNotesCompleteAtIntake,
          member_id_present_at_intake: form.memberIdPresentAtIntake,
          authorization_required: form.authorizationRequired,
          authorization_status: form.authorizationStatus,
          missing_information_at_intake: form.missingInformationAtIntake,
          suspected_duplicate_at_intake: form.suspectedDuplicateAtIntake,
          any_intake_issue_at_intake: form.anyIntakeIssueAtIntake,
          initial_issue_category: form.initialIssueCategory,
          workflow_status: form.workflowStatus,
          assigned_coordinator: form.assignedCoordinator || null,
          last_follow_up_date: form.lastFollowUpDate || null,
          days_open: Number(form.daysOpen),
          next_action: form.nextAction || null,
          ready_date: form.readyDate || null,
          days_to_ready: form.daysToReady ? Number(form.daysToReady) : null,
          possible_match_referral_id: form.possibleMatchReferralId || null,
        }),
      })

      if (!response.ok) throw new Error(await errorMessage(response))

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
              Record all fields from the CommunityCare synthetic referral intake
              workflow.
            </p>
          </div>
          <div className="privacy-note">
            <span aria-hidden="true">◆</span>
            Use synthetic patient information only
          </div>
        </section>

        <div className="workspace">
          <form className="referral-form" onSubmit={createReferral}>
            <section className="form-section" aria-labelledby="identity-heading">
              <div className="section-heading">
                <span className="section-number">1</span>
                <div>
                  <h2 id="identity-heading">Referral identification</h2>
                  <p>Identify when, where, and how the referral arrived.</p>
                </div>
              </div>
              <div className="field-grid">
                <Field label="Referral ID" name="referral-id" onChange={(value) => updateField('referralId', value)} required value={form.referralId} />
                <Field label="Received at" name="received-at" onChange={(value) => updateField('receivedAt', value)} required type="datetime-local" value={form.receivedAt} />
                <Field label="Site" name="site" onChange={(value) => updateField('site', value)} required value={form.site} />
                <Field label="Source channel" name="source-channel" onChange={(value) => updateField('sourceChannel', value)} required value={form.sourceChannel} />
                <Field label="Patient ID" name="patient-id" onChange={(value) => updateField('patientId', value)} required value={form.patientId} />
              </div>
            </section>

            <section className="form-section" aria-labelledby="coverage-heading">
              <div className="section-heading">
                <span className="section-number">2</span>
                <div>
                  <h2 id="coverage-heading">Coverage &amp; requested care</h2>
                  <p>Record coverage, service line, urgency, and referral source.</p>
                </div>
              </div>
              <div className="field-grid">
                <Field label="Payer" name="payer" onChange={(value) => updateField('payer', value)} required value={form.payer} />
                <Field label="Plan" name="plan" onChange={(value) => updateField('plan', value)} required value={form.plan} />
                <Field label="Service line" name="service-line" onChange={(value) => updateField('serviceLine', value)} required value={form.serviceLine} />
                <Field label="Urgency" name="urgency" onChange={() => undefined} required value={form.urgency}>
                  <select id="urgency" onChange={(event) => updateField('urgency', event.target.value as Urgency)} value={form.urgency}>
                    <option>Routine</option>
                    <option>Urgent</option>
                  </select>
                </Field>
                <Field label="Referring provider ID" name="referring-provider-id" onChange={(value) => updateField('referringProviderId', value)} required value={form.referringProviderId} />
              </div>
            </section>

            <section className="form-section" aria-labelledby="checks-heading">
              <div className="section-heading">
                <span className="section-number">3</span>
                <div>
                  <h2 id="checks-heading">Intake checks</h2>
                  <p>Capture completeness, authorization, and intake issues.</p>
                </div>
              </div>
              <div className="field-grid">
                <BooleanField label="Referral/order present at intake" name="referral-order-present" onChange={(value) => updateField('referralOrderPresentAtIntake', value)} value={form.referralOrderPresentAtIntake} />
                <BooleanField label="Clinical notes complete at intake" name="clinical-notes-complete" onChange={(value) => updateField('clinicalNotesCompleteAtIntake', value)} value={form.clinicalNotesCompleteAtIntake} />
                <BooleanField label="Member ID present at intake" name="member-id-present" onChange={(value) => updateField('memberIdPresentAtIntake', value)} value={form.memberIdPresentAtIntake} />
                <BooleanField label="Authorization required" name="authorization-required" onChange={(value) => updateField('authorizationRequired', value)} value={form.authorizationRequired} />
                <Field label="Authorization status" name="authorization-status" onChange={(value) => updateField('authorizationStatus', value)} required value={form.authorizationStatus} />
                <BooleanField label="Missing information at intake" name="missing-information" onChange={(value) => updateField('missingInformationAtIntake', value)} value={form.missingInformationAtIntake} />
                <BooleanField label="Suspected duplicate at intake" name="suspected-duplicate" onChange={(value) => updateField('suspectedDuplicateAtIntake', value)} value={form.suspectedDuplicateAtIntake} />
                <BooleanField label="Any intake issue at intake" name="any-intake-issue" onChange={(value) => updateField('anyIntakeIssueAtIntake', value)} value={form.anyIntakeIssueAtIntake} />
                <Field label="Initial issue category" name="initial-issue-category" onChange={(value) => updateField('initialIssueCategory', value)} required value={form.initialIssueCategory} />
              </div>
            </section>

            <section className="form-section" aria-labelledby="workflow-heading">
              <div className="section-heading">
                <span className="section-number">4</span>
                <div>
                  <h2 id="workflow-heading">Workflow &amp; follow-up</h2>
                  <p>Record ownership, timing, next action, and possible matches.</p>
                </div>
              </div>
              <div className="field-grid">
                <Field label="Workflow status" name="workflow-status" onChange={() => undefined} required value={form.workflowStatus}>
                  <select id="workflow-status" onChange={(event) => updateField('workflowStatus', event.target.value as WorkflowStatus)} value={form.workflowStatus}>
                    <option>Received</option>
                    <option>Awaiting Authorization</option>
                    <option>Closed Complete</option>
                    <option>Duplicate Review</option>
                    <option>Needs Information</option>
                    <option>Ready to Schedule</option>
                    <option>Scheduled</option>
                  </select>
                </Field>
                <Field label="Assigned coordinator" name="assigned-coordinator" onChange={(value) => updateField('assignedCoordinator', value)} optional value={form.assignedCoordinator} />
                <Field label="Last follow-up date" name="last-follow-up-date" onChange={(value) => updateField('lastFollowUpDate', value)} optional type="date" value={form.lastFollowUpDate} />
                <Field label="Days open" name="days-open" onChange={(value) => updateField('daysOpen', value)} required type="number" value={form.daysOpen} />
                <Field label="Next action" name="next-action" onChange={(value) => updateField('nextAction', value)} optional value={form.nextAction} />
                <Field label="Ready date" name="ready-date" onChange={(value) => updateField('readyDate', value)} optional type="date" value={form.readyDate} />
                <Field label="Days to ready" name="days-to-ready" onChange={(value) => updateField('daysToReady', value)} optional type="number" value={form.daysToReady} />
                <Field label="Possible match referral ID" name="possible-match-referral-id" onChange={(value) => updateField('possibleMatchReferralId', value)} optional value={form.possibleMatchReferralId} />
              </div>
            </section>

            <div className="form-actions">
              <p><span aria-hidden="true">*</span> Required fields</p>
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
                <div className="success-icon" aria-hidden="true">✓</div>
                <p className="eyebrow">Successfully submitted</p>
                <h2>Referral received</h2>
                <p className="confirmation-copy">The complete intake record is saved.</p>
                <div className={`notification-outcome notification-${savedReferral.notification_status}`} role={savedReferral.notification_status === 'fallback' ? 'alert' : 'status'}>
                  <strong>{savedReferral.notification_status === 'sent' ? 'Discord notified' : 'Notification fallback'}</strong>
                  <span>{savedReferral.notification_message}</span>
                </div>
                <dl>
                  <div><dt>Referral ID</dt><dd>{savedReferral.referral_id}</dd></div>
                  <div><dt>Status</dt><dd><span className="status-dot" aria-hidden="true" />{savedReferral.workflow_status}</dd></div>
                  <div><dt>Patient ID</dt><dd>{savedReferral.patient_id}</dd></div>
                  <div><dt>Site</dt><dd>{savedReferral.site}</dd></div>
                  <div><dt>Received</dt><dd>{new Date(savedReferral.received_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</dd></div>
                </dl>
                <button className="secondary-button" onClick={() => setSavedReferral(null)} type="button">Enter another referral</button>
              </section>
            ) : (
              <section className="progress-card">
                <p className="eyebrow">Complete intake</p>
                <h2>One shared record</h2>
                <ol>
                  <li><span>1</span><div><strong>All 27 fields are captured</strong><p>The form matches the synthetic workbook.</p></div></li>
                  <li><span>2</span><div><strong>The referral is saved</strong><p>Referral ID is the stable database key.</p></div></li>
                  <li><span>3</span><div><strong>Discord is notified</strong><p>The card shows only ID, status, and time.</p></div></li>
                </ol>
              </section>
            )}
          </aside>
        </div>
      </main>
    </div>
  )
}
