import { useEffect, useMemo, useState } from 'react'
import { listReferrals } from '../../api/referralsApi'
import {
  WORKFLOW_STATUSES,
  type ReferralRecord,
  type WorkflowStatus,
} from '../../model/referral'
import './StatusOverviewPage.css'

const CLOSED_STATUSES: WorkflowStatus[] = ['Closed Complete']

export function StatusOverviewPage() {
  const [referrals, setReferrals] = useState<ReferralRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      setIsLoading(true)
      setLoadError('')
      try {
        setReferrals(await listReferrals(controller.signal))
      } catch (error) {
        if (
          controller.signal.aborted ||
          (error instanceof Error && error.name === 'AbortError')
        ) return
        setLoadError(
          error instanceof Error
            ? error.message
            : 'Unable to load referral statuses. Please try again.',
        )
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    void load()
    return () => controller.abort()
  }, [])

  const statusCounts = useMemo(() => {
    const openStatuses = WORKFLOW_STATUSES.filter(
      (status) => !CLOSED_STATUSES.includes(status),
    )
    const counts = new Map<WorkflowStatus, number>(
      openStatuses.map((status) => [status, 0]),
    )

    for (const referral of referrals) {
      if (counts.has(referral.workflow_status)) {
        counts.set(
          referral.workflow_status,
          (counts.get(referral.workflow_status) ?? 0) + 1,
        )
      }
    }

    return openStatuses.map((status) => ({
      status,
      count: counts.get(status) ?? 0,
    }))
  }, [referrals])

  const totalOpen = statusCounts.reduce((total, item) => total + item.count, 0)

  return (
    <main className="page-shell status-overview-page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <span>Referrals</span><span aria-hidden="true">/</span>
        <strong>Status overview</strong>
      </nav>
      <section className="page-intro status-overview-intro">
        <div>
          <p className="eyebrow">Referral report</p>
          <h1>Status overview</h1>
          <p>See how many referrals are currently in each open workflow status.</p>
        </div>
        <div className="record-count" aria-live="polite">
          <strong>{totalOpen}</strong>
          <span>open referrals</span>
        </div>
      </section>

      {isLoading && (
        <div className="status-overview-state">Loading referral statuses…</div>
      )}
      {loadError && (
        <div className="status-overview-state status-overview-error" role="alert">
          <strong>Referral statuses could not be loaded</strong>
          <span>{loadError}</span>
        </div>
      )}
      {!isLoading && !loadError && (
        <section
          className="status-count-grid"
          aria-label="Open referrals by status"
        >
          {statusCounts.map(({ status, count }) => (
            <article className="status-count-card" key={status}>
              <h2>{status}</h2>
              <p>{count}</p>
              <span>{count === 1 ? 'referral' : 'referrals'}</span>
            </article>
          ))}
        </section>
      )}
      <p className="status-overview-note">
        Closed Complete referrals are excluded from this overview.
      </p>
    </main>
  )
}
