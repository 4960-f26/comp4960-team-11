import './ReferralFilters.css'

type ReferralFiltersProps = {
  onSearchChange: (value: string) => void
  onStatusChange: (value: string) => void
  search: string
  status: string
  statuses: string[]
}

export function ReferralFilters({
  onSearchChange,
  onStatusChange,
  search,
  status,
  statuses,
}: ReferralFiltersProps) {
  return (
    <div className="table-toolbar">
      <div className="field table-search">
        <label htmlFor="referral-search">Search referrals</label>
        <input
          id="referral-search"
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Referral ID, patient ID, site, service line…"
          type="search"
          value={search}
        />
      </div>
      <div className="field table-filter">
        <label htmlFor="status-filter">Workflow status</label>
        <select
          id="status-filter"
          onChange={(event) => onStatusChange(event.target.value)}
          value={status}
        >
          <option value="">All statuses</option>
          {statuses.map((availableStatus) => (
            <option key={availableStatus} value={availableStatus}>
              {availableStatus}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
