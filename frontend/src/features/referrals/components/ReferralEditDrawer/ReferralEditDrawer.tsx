import { useEffect, useRef, useState, type FormEvent } from 'react'
import { updateReferral, updateReferralStatus } from '../../api/referralsApi'
import {
  formValuesToPayload,
  WORKFLOW_STATUSES,
  type WorkflowStatus,
  referralToFormValues,
  type ReferralFormValues,
  type ReferralRecord,
} from '../../model/referral'
import { FormControl } from '../FormControl/FormControl'
import type { UpdateReferralField } from '../ReferralForm/ReferralForm.types'
import { CoverageSection } from '../ReferralForm/sections/CoverageSection'
import { IntakeChecksSection } from '../ReferralForm/sections/IntakeChecksSection'
import { ReferralIdentitySection } from '../ReferralForm/sections/ReferralIdentitySection'
import { WorkflowSection } from '../ReferralForm/sections/WorkflowSection'
import '../ReferralForm/ReferralForm.css'
import './ReferralEditDrawer.css'

type ReferralEditDrawerProps = {
  onClose: () => void
  onSaved: (referral: ReferralRecord) => void
  referral: ReferralRecord
  statusOnly?: boolean
}

export function ReferralEditDrawer({
  onClose,
  onSaved,
  referral,
  statusOnly = false,
}: ReferralEditDrawerProps) {
  const [form, setForm] = useState<ReferralFormValues>(() =>
    referralToFormValues(referral),
  )
  const [saveError, setSaveError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeButtonRef.current?.focus()
  }, [])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isSaving) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isSaving, onClose])

  const updateField: UpdateReferralField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaveError('')
    setIsSaving(true)
    try {
      const updated = statusOnly
        ? await updateReferralStatus(referral.referral_id, form.workflowStatus)
        : await updateReferral(referral.referral_id, formValuesToPayload(form))
      onSaved(updated)
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Unable to update the referral. Please try again.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div
      className="drawer-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) onClose()
      }}
    >
      <aside
        aria-labelledby="edit-referral-title"
        aria-modal="true"
        className="referral-drawer"
        role="dialog"
      >
        <header className="drawer-header">
          <div>
            <p className="eyebrow">Referral record</p>
            <h2 id="edit-referral-title">{statusOnly ? 'Change status for' : 'Edit'} {referral.referral_id}</h2>
          </div>
          <button
            aria-label="Close referral editor"
            className="drawer-close"
            disabled={isSaving}
            onClick={onClose}
            ref={closeButtonRef}
            type="button"
          >
            ×
          </button>
        </header>

        <form className="drawer-form" onSubmit={handleSubmit}>
          {statusOnly ? (
            <section className="form-section">
              <FormControl label="Workflow status" name="status-update" required>
                <select
                  id="status-update"
                  onChange={(event) => updateField('workflowStatus', event.target.value as WorkflowStatus)}
                  value={form.workflowStatus}
                >
                  {WORKFLOW_STATUSES.map((status) => <option key={status}>{status}</option>)}
                </select>
              </FormControl>
            </section>
          ) : (
            <>
              <ReferralIdentitySection form={form} referralIdReadOnly updateField={updateField} />
              <CoverageSection form={form} updateField={updateField} />
              <IntakeChecksSection form={form} updateField={updateField} />
              <WorkflowSection form={form} updateField={updateField} />
            </>
          )}

          {saveError && (
            <div className="drawer-alert" role="alert">
              <strong>Referral not updated</strong>
              <span>{saveError}</span>
            </div>
          )}

          <footer className="drawer-actions">
            <button
              className="drawer-cancel"
              disabled={isSaving}
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button disabled={isSaving} type="submit">
              {isSaving ? 'Saving…' : 'Save changes'}
            </button>
          </footer>
        </form>
      </aside>
    </div>
  )
}
