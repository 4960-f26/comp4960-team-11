import './ReferralProgress.css'

export function ReferralProgress() {
  return (
    <section className="progress-card">
      <p className="eyebrow">Complete intake</p>
      <h2>One shared record</h2>
      <ol>
        <li><span>1</span><div><strong>All 27 fields are captured</strong><p>The form matches the synthetic workbook.</p></div></li>
        <li><span>2</span><div><strong>The referral is saved</strong><p>Referral ID is the stable database key.</p></div></li>
        <li><span>3</span><div><strong>Discord is notified</strong><p>The card shows only ID, status, and time.</p></div></li>
      </ol>
    </section>
  )
}
