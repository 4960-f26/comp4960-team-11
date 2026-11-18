import { FormControl } from '../../FormControl/FormControl'
import type { Urgency } from '../../../model/referral'
import type { ReferralFormSectionProps } from '../ReferralForm.types'

export function CoverageSection({ form, updateField }: ReferralFormSectionProps) {
  return (
    <section className="form-section" aria-labelledby="coverage-heading">
      <div className="section-heading">
        <span className="section-number">2</span>
        <div>
          <h2 id="coverage-heading">Coverage &amp; requested care</h2>
          <p>Record coverage, service line, urgency, and referral source.</p>
        </div>
      </div>
      <div className="field-grid">
        <FormControl label="Payer" name="payer" onChange={(value) => updateField('payer', value)} required value={form.payer} />
        <FormControl label="Plan" name="plan" onChange={(value) => updateField('plan', value)} required value={form.plan} />
        <FormControl label="Service line" name="service-line" onChange={(value) => updateField('serviceLine', value)} required value={form.serviceLine} />
        <FormControl label="Urgency" name="urgency" required>
          <select id="urgency" onChange={(event) => updateField('urgency', event.target.value as Urgency)} value={form.urgency}>
            <option>Routine</option>
            <option>Urgent</option>
          </select>
        </FormControl>
        <FormControl label="Referring provider ID" name="referring-provider-id" onChange={(value) => updateField('referringProviderId', value)} required value={form.referringProviderId} />
      </div>
    </section>
  )
}
