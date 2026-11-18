import type { ReferralFormValues } from '../../model/referral'

export type UpdateReferralField = <Key extends keyof ReferralFormValues>(
  field: Key,
  value: ReferralFormValues[Key],
) => void

export type ReferralFormSectionProps = {
  form: ReferralFormValues
  updateField: UpdateReferralField
}
