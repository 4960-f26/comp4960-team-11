import './DuplicateReferralWarning.css'

type DuplicateReferralWarningProps = {
  isSubmitting: boolean
  matchingReferralId: string
  onBypass: () => void
  onCancel: () => void
}

export function DuplicateReferralWarning({
  isSubmitting,
  matchingReferralId,
  onBypass,
  onCancel,
}: DuplicateReferralWarningProps) {
  return (
    <section
      aria-labelledby="duplicate-warning-title"
      aria-modal="true"
      className="duplicate-warning"
      role="alertdialog"
    >
      <div aria-hidden="true" className="duplicate-warning-icon">!</div>
      <div>
        <p className="eyebrow">Possible duplicate</p>
        <h2 id="duplicate-warning-title">Referral not submitted</h2>
        <p>
          Critical fields match existing referral{' '}
          <strong>{matchingReferralId}</strong>. Review the referral before
          continuing.
        </p>
        <p className="duplicate-warning-note">
          Submitting anyway records the bypass and notifies coordinators in
          Discord.
        </p>
        <div className="duplicate-warning-actions">
          <button
            className="secondary-button"
            disabled={isSubmitting}
            onClick={onCancel}
            type="button"
          >
            Go back and review
          </button>
          <button
            disabled={isSubmitting}
            onClick={onBypass}
            type="button"
          >
            {isSubmitting ? 'Submitting…' : 'Submit anyway'}
          </button>
        </div>
      </div>
    </section>
  )
}
