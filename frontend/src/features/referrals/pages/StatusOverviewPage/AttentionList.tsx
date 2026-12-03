import { useState } from 'react'
import type { ReferralRecord, WorkflowStatus } from '../../model/referral'
import './AttentionList.css'

export function AttentionList({ referrals, closedStatuses }: {
  referrals: ReferralRecord[]
  closedStatuses: WorkflowStatus[]
}) {
  const [clinic, setClinic] = useState('')
  const clinics = [...new Set(referrals.map((referral) => referral.site))].sort()
  const items = referrals
    .filter((referral) =>
      !closedStatuses.includes(referral.workflow_status) &&
      (!clinic || referral.site === clinic),
    )
    .sort((a, b) => b.days_open - a.days_open || a.referral_id.localeCompare(b.referral_id))

  return (
    <section className="referrals-card attention-list" aria-labelledby="attention-heading">
      <div className="attention-heading">
        <h2 id="attention-heading">Referrals needing attention</h2>
        <label>
          Clinic
          <select value={clinic} onChange={(event) => setClinic(event.target.value)}>
            <option value="">All clinics</option>
            {clinics.map((site) => <option key={site}>{site}</option>)}
          </select>
        </label>
      </div>
      {items.length === 0 ? (
        <p className="table-state">No open referrals for the selected clinics.</p>
      ) : (
        <div className="table-scroll">
          <table aria-labelledby="attention-heading">
            <thead>
              <tr>
                <th scope="col">Referral ID</th>
                <th scope="col">Clinic</th>
                <th scope="col">Status</th>
                <th scope="col">Urgency</th>
                <th scope="col">Days open</th>
                <th scope="col">Next action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((referral) => (
                <tr key={referral.referral_id}>
                  <th scope="row">{referral.referral_id}</th>
                  <td>{referral.site}</td>
                  <td>{referral.workflow_status}</td>
                  <td>{referral.urgency}</td>
                  <td>{referral.days_open}</td>
                  <td>{referral.next_action || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
