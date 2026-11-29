import { useState, type FormEvent } from 'react'
import {
  createReferral,
  DuplicateReferralError,
} from '../../api/referralsApi'
import {
  EMPTY_REFERRAL_FORM,
  formValuesToPayload,
  type ReferralFormValues,
  type ReferralSubmission,
} from '../../model/referral'
import type { UpdateReferralField } from './ReferralForm.types'
import { DuplicateReferralWarning } from '../DuplicateReferralWarning/DuplicateReferralWarning'
import { CoverageSection } from './sections/CoverageSection'
import { IntakeChecksSection } from './sections/IntakeChecksSection'
import { ReferralIdentitySection } from './sections/ReferralIdentitySection'
import { WorkflowSection } from './sections/WorkflowSection'
import './ReferralForm.css'

type ReferralFormProps = {
  showWorkflow?: boolean
  onSubmitted: (referral: ReferralSubmission) => void
}

export function ReferralForm({ onSubmitted, showWorkflow = true }: ReferralFormProps) {
  const [form, setForm] = useState<ReferralFormValues>(EMPTY_REFERRAL_FORM)
  const [submitError, setSubmitError] = useState('')
  const [duplicateMatchId, setDuplicateMatchId] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const updateField: UpdateReferralField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setDuplicateMatchId(null)
  }

  async function submitReferral(bypassDuplicateWarning: boolean) {
    setSubmitError('')
    setIsSubmitting(true)

    try {
      const referral = await createReferral(
        formValuesToPayload(form),
        bypassDuplicateWarning,
      )
      onSubmitted(referral)
      setForm(EMPTY_REFERRAL_FORM)
      setDuplicateMatchId(null)
    } catch (error) {
      if (error instanceof DuplicateReferralError) {
        setDuplicateMatchId(error.matchingReferralId)
        return
      }
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Unable to submit the referral. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await submitReferral(false)
  }

  return (
    <form className="referral-form" onSubmit={handleSubmit}>
      <ReferralIdentitySection form={form} updateField={updateField} />
      <CoverageSection form={form} updateField={updateField} />
      <IntakeChecksSection form={form} updateField={updateField} />
      {showWorkflow && <WorkflowSection form={form} updateField={updateField} />}

      <div className="form-actions">
        <p><span aria-hidden="true">*</span> Required fields</p>
        <button disabled={isSubmitting} type="submit">
          {isSubmitting ? 'Submitting…' : 'Submit referral'}
          {!isSubmitting && <span aria-hidden="true">→</span>}
        </button>
      </div>

      {duplicateMatchId && (
        <DuplicateReferralWarning
          isSubmitting={isSubmitting}
          matchingReferralId={duplicateMatchId}
          onBypass={() => void submitReferral(true)}
          onCancel={() => setDuplicateMatchId(null)}
        />
      )}

      {submitError && (
        <div className="alert alert-error" role="alert">
          <strong>Referral not submitted</strong>
          <span>{submitError}</span>
        </div>
      )}
    </form>
  )
}
