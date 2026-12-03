import { useState, type FormEvent } from 'react'
import { WORKFLOW_STATUSES, type ReferralRecord, type WorkflowStatus } from '../../model/referral'

const CLINICS = ['Central', 'North', 'South']

export function MonthlyReport({ referrals }: { referrals: ReferralRecord[] }) {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7))
  const [clinic, setClinic] = useState('')
  const [report, setReport] = useState<{ month: string; clinic: string } | null>(null)
  const [selection, setSelection] = useState<{ site: string; status: WorkflowStatus } | null>(null)
  const clinics = [...new Set([...CLINICS, ...referrals.map(({ site }) => site)])].sort()
  const groups = new Map<string, Map<WorkflowStatus, ReferralRecord[]>>()

  for (const referral of referrals) {
    if (new Date(referral.received_at).toISOString().slice(0, 7) !== report?.month) continue
    const statuses = groups.get(referral.site) ?? new Map<WorkflowStatus, ReferralRecord[]>()
    const matches = statuses.get(referral.workflow_status) ?? []
    matches.push(referral)
    statuses.set(referral.workflow_status, matches)
    groups.set(referral.site, statuses)
  }

  const selectedReferrals = selection ? groups.get(selection.site)?.get(selection.status) ?? [] : []

  function runReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setReport({ month, clinic })
    setSelection(null)
  }

  return (
    <section className="referrals-card monthly-report" aria-labelledby="monthly-report-heading">
      <div className="table-state">
        <h2 id="monthly-report-heading">Monthly status report</h2>
        <form className="monthly-report-filters" onSubmit={runReport}>
          <label>
            Received month (UTC)
            <input type="month" required value={month} onChange={(event) => setMonth(event.target.value)} />
          </label>
          <label>
            Clinic
            <select value={clinic} onChange={(event) => setClinic(event.target.value)}>
              <option value="">All clinics</option>
              {clinics.map((site) => <option key={site}>{site}</option>)}
            </select>
          </label>
          <button type="submit">Run report</button>
        </form>
        <p>Counts use each referral’s current workflow status.</p>
      </div>
      {report && (
        <div className="table-scroll">
          <table>
            <caption>Referral counts for {report.month} · {report.clinic || 'All clinics'}</caption>
            <thead>
              <tr>
                <th scope="col">Clinic</th>
                {WORKFLOW_STATUSES.map((status) => <th scope="col" key={status}>{status}</th>)}
              </tr>
            </thead>
            <tbody>
              {(report.clinic ? [report.clinic] : clinics).map((site) => (
                <tr key={site}>
                  <th scope="row">{site}</th>
                  {WORKFLOW_STATUSES.map((status) => {
                    const count = groups.get(site)?.get(status)?.length ?? 0
                    return (
                      <td key={status}>
                        {count > 0 ? (
                          <button type="button" className="table-edit-button"
                            aria-label={`${site}, ${status}: ${count} ${count === 1 ? 'referral' : 'referrals'}`}
                            aria-pressed={selection?.site === site && selection.status === status}
                            onClick={() => setSelection({ site, status })}
                          >
                            {count}
                          </button>
                        ) : 0}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selection && (
        <div className="table-state" aria-live="polite">
          <h3>{selection.site} · {selection.status}</h3>
          <ul>
            {selectedReferrals.map((referral) => (
              <li key={referral.referral_id}>
                {referral.referral_id} · {referral.urgency} · {new Date(referral.received_at).toISOString().slice(0, 10)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
