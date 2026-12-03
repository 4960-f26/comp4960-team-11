import { useEffect, useMemo, useState } from 'react'
import { AttentionList } from './AttentionList'
import { listReferrals } from '../../api/referralsApi'
import {
  WORKFLOW_STATUSES,
  type ReferralRecord,
  type WorkflowStatus,
} from '../../model/referral'
import { MonthlyReport } from './MonthlyReport'
import './StatusOverviewPage.css'

const CLOSED_STATUSES: WorkflowStatus[] = ['Closed Complete']

export function StatusOverviewPage({ showMonthlyReport = false }: { showMonthlyReport?: boolean }) {
  const [referrals, setReferrals] = useState<ReferralRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [refresh, setRefresh] = useState(0)

  function refreshReferrals() {
    setIsLoading(true)
    setLoadError('')
    setRefresh((attempt) => attempt + 1)
  }

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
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
  }, [refresh])

  const statusCounts = useMemo(() => {
    const openStatuses = WORKFLOW_STATUSES.filter(
      (status) => !CLOSED_STATUSES.includes(status),
    )
    const statusStats = new Map<
      WorkflowStatus,
      { count: number; oldestDaysOpen: number | null }
    >(
      openStatuses.map((status) => [
        status,
        { count: 0, oldestDaysOpen: null },
      ]),
    )

    for (const referral of referrals) {
      const stats = statusStats.get(referral.workflow_status)
      if (stats) {
        stats.count += 1
        stats.oldestDaysOpen =
          stats.oldestDaysOpen === null
            ? referral.days_open
            : Math.max(stats.oldestDaysOpen, referral.days_open)
      }
    }

    return openStatuses.map((status) => ({
      status,
      ...statusStats.get(status)!,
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
          <button type="button" disabled={isLoading} onClick={refreshReferrals}>
            Refresh referrals
          </button>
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
          {statusCounts.map(({ status, count, oldestDaysOpen }) => (
            <article className="status-count-card" key={status}>
              <h2>{status}</h2>
              <p>{count}</p>
              <span>{count === 1 ? 'referral' : 'referrals'}</span>
              <div className="status-oldest">
                <span>Oldest waiting</span>
                <strong>
                  {oldestDaysOpen === null
                    ? 'No referrals'
                    : `${oldestDaysOpen} ${oldestDaysOpen === 1 ? 'day' : 'days'}`}
                </strong>
              </div>
            </article>
          ))}
        </section>
      )}
      <div hidden={isLoading || Boolean(loadError)}>
        <AttentionList referrals={referrals} closedStatuses={CLOSED_STATUSES} />
      </div>
      <p className="status-overview-note">
        Closed Complete referrals are excluded from this overview.
      </p>
      {showMonthlyReport && !isLoading && !loadError && <MonthlyReport referrals={referrals} />}
    </main>
  )
}
