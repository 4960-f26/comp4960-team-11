import type { Role } from '../../../auth/authApi'
import { useEffect, useMemo, useState } from 'react'
import { listReferrals } from '../../api/referralsApi'
import { ReferralEditDrawer } from '../../components/ReferralEditDrawer/ReferralEditDrawer'
import { ReferralFilters } from '../../components/ReferralFilters/ReferralFilters'
import { ReferralsTable } from '../../components/ReferralsTable/ReferralsTable'
import type { ReferralRecord } from '../../model/referral'
import { ReferralHistory } from './ReferralHistory'
import './ReferralsPage.css'

export function ReferralsPage({ role = 'coordinator' }: { role?: Role }) {
  const statusOnly = role === 'clinician'
  const canEdit = role === 'coordinator' || role === 'admin' || statusOnly
  const canViewHistory = ['coordinator', 'manager', 'compliance', 'admin'].includes(role)
  const [historyReferralId, setHistoryReferralId] = useState<string | null>(null)
  const [referrals, setReferrals] = useState<ReferralRecord[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [selectedReferral, setSelectedReferral] = useState<ReferralRecord | null>(null)
  const [updateMessage, setUpdateMessage] = useState('')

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

  function handleReferralSaved(updatedReferral: ReferralRecord) {
    setReferrals((current) =>
      current.map((referral) =>
        referral.referral_id === updatedReferral.referral_id
          ? updatedReferral
          : referral,
      ),
    )
    setSelectedReferral(null)
    setUpdateMessage(`Referral ${updatedReferral.referral_id} was updated.`)
  }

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
        {updateMessage && (
          <div className="update-message" role="status">{updateMessage}</div>
        )}
        {!isLoading && !loadError && (
          <ReferralsTable
            onEdit={canEdit ? (referral) => {
              setUpdateMessage('')
              setSelectedReferral(referral)
            } : undefined}
            onHistory={canViewHistory ? (referral) => setHistoryReferralId(referral.referral_id) : undefined}
            statusOnly={statusOnly}
            referrals={filteredReferrals}
          />
        )}
      </section>
      {canViewHistory && historyReferralId && (
        <ReferralHistory
          key={historyReferralId}
          referralId={historyReferralId}
          onClose={() => setHistoryReferralId(null)}
        />
      )}
      {selectedReferral && (
        <ReferralEditDrawer
          key={selectedReferral.referral_id}
          onClose={() => setSelectedReferral(null)}
          onSaved={handleReferralSaved}
          referral={selectedReferral}
          statusOnly={statusOnly}
        />
      )}
    </main>
  )
}
