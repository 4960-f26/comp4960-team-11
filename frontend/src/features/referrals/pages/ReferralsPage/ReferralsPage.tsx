import { useEffect, useMemo, useState } from 'react'
import { listReferrals } from '../../api/referralsApi'
import { ReferralFilters } from '../../components/ReferralFilters/ReferralFilters'
import { ReferralsTable } from '../../components/ReferralsTable/ReferralsTable'
import type { ReferralRecord } from '../../model/referral'
import './ReferralsPage.css'

export function ReferralsPage() {
  const [referrals, setReferrals] = useState<ReferralRecord[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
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
        setLoadError(error instanceof Error ? error.message : 'Unable to load referrals. Please try again.')
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }
    void load()
    return () => controller.abort()
  }, [])

  const statuses = useMemo(
    () => Array.from(new Set(referrals.map(({ workflow_status }) => workflow_status))).sort(),
    [referrals],
  )

  const filteredReferrals = useMemo(() => {
    const query = search.trim().toLowerCase()
    return referrals.filter((referral) => {
      const matchesStatus = !statusFilter || referral.workflow_status === statusFilter
      const matchesSearch = !query || [
        referral.referral_id,
        referral.patient_id,
        referral.site,
        referral.service_line,
        referral.payer,
        referral.assigned_coordinator ?? '',
      ].some((value) => value.toLowerCase().includes(query))
      return matchesStatus && matchesSearch
    })
  }, [referrals, search, statusFilter])

  return (
    <main id="top" className="page-shell referrals-page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <span>Referrals</span><span aria-hidden="true">/</span><strong>All referrals</strong>
      </nav>
      <section className="page-intro referrals-intro">
        <div>
          <p className="eyebrow">Referral registry</p>
          <h1>All referrals</h1>
          <p>Review every synthetic intake record synchronized from the workbook.</p>
        </div>
        <div className="record-count" aria-live="polite">
          <strong>{filteredReferrals.length}</strong>
          <span>{filteredReferrals.length === 1 ? 'record' : 'records'}</span>
        </div>
      </section>
      <section className="referrals-card" aria-label="Referral records">
        <ReferralFilters onSearchChange={setSearch} onStatusChange={setStatusFilter} search={search} status={statusFilter} statuses={statuses} />
        {isLoading && <div className="table-state">Loading referrals…</div>}
        {loadError && (
          <div className="table-state table-state-error" role="alert">
            <strong>Referrals could not be loaded</strong><span>{loadError}</span>
          </div>
        )}
        {!isLoading && !loadError && <ReferralsTable referrals={filteredReferrals} />}
      </section>
    </main>
  )
}
