import { FormControl } from '../../FormControl/FormControl'
import type { ReferralFormSectionProps } from '../ReferralForm.types'

export function ReferralIdentitySection({
  form,
  updateField,
  referralIdReadOnly = false,
}: ReferralFormSectionProps & { referralIdReadOnly?: boolean }) {
  return (
    <section className="form-section" aria-labelledby="identity-heading">
      <div className="section-heading">
        <span className="section-number">1</span>
        <div>
          <h2 id="identity-heading">Referral identification</h2>
          <p>Identify when, where, and how the referral arrived.</p>
        </div>
      </div>
      <div className="field-grid">
        <FormControl label="Referral ID" name="referral-id" onChange={(value) => updateField('referralId', value)} readOnly={referralIdReadOnly} required value={form.referralId} />
        <FormControl label="Received at" name="received-at" onChange={(value) => updateField('receivedAt', value)} required type="datetime-local" value={form.receivedAt} />
        <FormControl label="Site" name="site" onChange={(value) => updateField('site', value)} required value={form.site} />
        <FormControl label="Source channel" name="source-channel" onChange={(value) => updateField('sourceChannel', value)} required value={form.sourceChannel} />
        <FormControl label="Patient ID" name="patient-id" onChange={(value) => updateField('patientId', value)} required value={form.patientId} />
      </div>
    </section>
  )
}
