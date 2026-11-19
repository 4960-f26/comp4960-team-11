import { BooleanControl, FormControl } from '../../FormControl/FormControl'
import type { ReferralFormSectionProps } from '../ReferralForm.types'

export function IntakeChecksSection({
  form,
  updateField,
}: ReferralFormSectionProps) {
  return (
    <section className="form-section" aria-labelledby="checks-heading">
      <div className="section-heading">
        <span className="section-number">3</span>
        <div>
          <h2 id="checks-heading">Intake checks</h2>
          <p>Capture completeness, authorization, and intake issues.</p>
        </div>
      </div>
      <div className="field-grid">
        <BooleanControl label="Referral/order present at intake" name="referral-order-present" onChange={(value) => updateField('referralOrderPresentAtIntake', value)} value={form.referralOrderPresentAtIntake} />
        <BooleanControl label="Clinical notes complete at intake" name="clinical-notes-complete" onChange={(value) => updateField('clinicalNotesCompleteAtIntake', value)} value={form.clinicalNotesCompleteAtIntake} />
        <BooleanControl label="Member ID present at intake" name="member-id-present" onChange={(value) => updateField('memberIdPresentAtIntake', value)} value={form.memberIdPresentAtIntake} />
        <BooleanControl label="Authorization required" name="authorization-required" onChange={(value) => updateField('authorizationRequired', value)} value={form.authorizationRequired} />
        <FormControl label="Authorization status" name="authorization-status" onChange={(value) => updateField('authorizationStatus', value)} required value={form.authorizationStatus} />
        <BooleanControl label="Missing information at intake" name="missing-information" onChange={(value) => updateField('missingInformationAtIntake', value)} value={form.missingInformationAtIntake} />
        <BooleanControl label="Suspected duplicate at intake" name="suspected-duplicate" onChange={(value) => updateField('suspectedDuplicateAtIntake', value)} value={form.suspectedDuplicateAtIntake} />
        <BooleanControl label="Any intake issue at intake" name="any-intake-issue" onChange={(value) => updateField('anyIntakeIssueAtIntake', value)} value={form.anyIntakeIssueAtIntake} />
        <FormControl label="Initial issue category" name="initial-issue-category" onChange={(value) => updateField('initialIssueCategory', value)} required value={form.initialIssueCategory} />
      </div>
    </section>
  )
}
