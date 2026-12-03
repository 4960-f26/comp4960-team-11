import type { ReferralRecord } from '../../model/referral'
import './ReferralsTable.css'

type ReferralColumn = {
  key: keyof ReferralRecord
  label: string
}

export const REFERRAL_COLUMNS: ReferralColumn[] = [
  { key: 'referral_id', label: 'Referral ID' },
  { key: 'received_at', label: 'Received at' },
  { key: 'site', label: 'Site' },
  { key: 'source_channel', label: 'Source channel' },
  { key: 'patient_id', label: 'Patient ID' },
  { key: 'payer', label: 'Payer' },
  { key: 'plan', label: 'Plan' },
  { key: 'service_line', label: 'Service line' },
  { key: 'urgency', label: 'Urgency' },
  { key: 'referring_provider_id', label: 'Referring provider ID' },
  { key: 'referral_order_present_at_intake', label: 'Referral/order present' },
  { key: 'clinical_notes_complete_at_intake', label: 'Clinical notes complete' },
  { key: 'member_id_present_at_intake', label: 'Member ID present' },
  { key: 'authorization_required', label: 'Authorization required' },
  { key: 'authorization_status', label: 'Authorization status' },
  { key: 'missing_information_at_intake', label: 'Missing information' },
  { key: 'suspected_duplicate_at_intake', label: 'Suspected duplicate' },
  { key: 'any_intake_issue_at_intake', label: 'Any intake issue' },
  { key: 'initial_issue_category', label: 'Initial issue category' },
  { key: 'workflow_status', label: 'Workflow status' },
  { key: 'assigned_coordinator', label: 'Assigned coordinator' },
  { key: 'last_follow_up_date', label: 'Last follow-up date' },
  { key: 'days_open', label: 'Days open' },
  { key: 'next_action', label: 'Next action' },
  { key: 'ready_date', label: 'Ready date' },
  { key: 'days_to_ready', label: 'Days to ready' },
  { key: 'possible_match_referral_id', label: 'Possible match ID' },
]

function displayValue(referral: ReferralRecord, key: keyof ReferralRecord) {
  const value = referral[key]
  if (value === null || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (key === 'received_at') {
    return new Date(String(value)).toLocaleString([], {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  }
  return String(value)
}

type ReferralsTableProps = {
  statusOnly?: boolean
  onHistory?: (referral: ReferralRecord) => void
  onEdit?: (referral: ReferralRecord) => void
  referrals: ReferralRecord[]
}

export function ReferralsTable({ onEdit, onHistory, referrals, statusOnly }: ReferralsTableProps) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {REFERRAL_COLUMNS.map((column) => (
              <th key={column.key} scope="col">{column.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {referrals.map((referral) => (
            <tr
              key={referral.referral_id}
              onClick={onEdit ? () => onEdit(referral) : undefined}
              onKeyDown={(event) => {
                if (event.key === 'Enter') onEdit?.(referral)
              }}
              tabIndex={onEdit ? 0 : undefined}
            >
              {REFERRAL_COLUMNS.map((column) =>
                column.key === 'referral_id' ? (
                  <td key={column.key}>
                    <div className="referral-id-cell">
                      <span>{referral.referral_id}</span>
                      {onHistory && (
                        <button
                          type="button"
                          className="table-edit-button"
                          aria-label={`View history for referral ${referral.referral_id}`}
                          onClick={(event) => {
                            event.stopPropagation()
                            onHistory(referral)
                          }}
                          onKeyDown={(event) => event.stopPropagation()}
                        >
                          History
                        </button>
                      )}
                      {onEdit && <button
                        aria-label={`${statusOnly ? 'Change status for' : 'Edit'} referral ${referral.referral_id}`}
                        className="table-edit-button"
                        onClick={(event) => {
                          event.stopPropagation()
                          onEdit(referral)
                        }}
                        onKeyDown={(event) => event.stopPropagation()}
                        type="button"
                      >
                        {statusOnly ? 'Change status' : 'Edit'}
                      </button>}
                    </div>
                  </td>
                ) : (
                  <td key={column.key}>{displayValue(referral, column.key)}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {referrals.length === 0 && (
        <div className="table-state">No referrals match these filters.</div>
      )}
    </div>
  )
}
