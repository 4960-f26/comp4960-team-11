import { useState } from 'react'
import { ReferralConfirmation } from '../../components/ReferralConfirmation/ReferralConfirmation'
import { ReferralForm } from '../../components/ReferralForm/ReferralForm'
import { ReferralProgress } from '../../components/ReferralProgress/ReferralProgress'
import type { ReferralSubmission } from '../../model/referral'
import './NewReferralPage.css'

export function NewReferralPage({ showWorkflow = true }: { showWorkflow?: boolean }) {
  const [savedReferral, setSavedReferral] = useState<ReferralSubmission | null>(null)

  return (
    <main id="top" className="page-shell">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <span>Referrals</span><span aria-hidden="true">/</span><strong>New referral</strong>
      </nav>
      <section className="page-intro">
        <div>
          <p className="eyebrow">Referral intake</p>
          <h1>Enter a new referral</h1>
          <p>Record all fields from the CommunityCare synthetic referral intake workflow.</p>
        </div>
        <div className="privacy-note"><span aria-hidden="true">◆</span>Use synthetic patient information only</div>
      </section>
      <div className="workspace">
        <ReferralForm onSubmitted={setSavedReferral} showWorkflow={showWorkflow} />
        <aside aria-label="Referral submission status">
          {savedReferral ? (
            <ReferralConfirmation onReset={() => setSavedReferral(null)} referral={savedReferral} />
          ) : (
            <ReferralProgress />
          )}
        </aside>
      </div>
    </main>
  )
}
