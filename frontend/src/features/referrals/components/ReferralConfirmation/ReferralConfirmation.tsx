import type { ReferralSubmission } from '../../model/referral'
import './ReferralConfirmation.css'

type ReferralConfirmationProps = {
  onReset: () => void
  referral: ReferralSubmission
}

export function ReferralConfirmation({
  onReset,
  referral,
}: ReferralConfirmationProps) {
  const notificationSent = referral.notification_status === 'sent'

  return (
    <section className="confirmation" aria-live="polite">
      <div className="success-icon" aria-hidden="true">✓</div>
      <p className="eyebrow">Successfully submitted</p>
      <h2>Referral received</h2>
      <p className="confirmation-copy">The complete intake record is saved.</p>
      <div
        className={`notification-outcome notification-${referral.notification_status}`}
        role={notificationSent ? 'status' : 'alert'}
      >
        <strong>{notificationSent ? 'Discord notified' : 'Notification fallback'}</strong>
        <span>{referral.notification_message}</span>
      </div>
      <dl>
        <div><dt>Referral ID</dt><dd>{referral.referral_id}</dd></div>
        <div><dt>Status</dt><dd><span className="status-dot" aria-hidden="true" />{referral.workflow_status}</dd></div>
        <div><dt>Patient ID</dt><dd>{referral.patient_id}</dd></div>
        <div><dt>Site</dt><dd>{referral.site}</dd></div>
        <div>
          <dt>Received</dt>
          <dd>{new Date(referral.received_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</dd>
        </div>
      </dl>
      <button className="secondary-button" onClick={onReset} type="button">
        Enter another referral
      </button>
    </section>
  )
}
