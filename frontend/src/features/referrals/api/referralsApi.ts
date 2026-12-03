import { apiFetch } from '../../auth/authApi'
export { resolveApiUrl } from '../../auth/authApi'
import type {
  ReferralRecord,
  ReferralSubmission,
  WorkflowStatus,
} from '../model/referral'

type ApiErrorBody = {
  detail?:
    | string
    | Array<{ loc?: Array<string | number>; msg?: string }>
    | {
        code?: string
        message?: string
        matching_referral_id?: string
      }
}

export class DuplicateReferralError extends Error {
  matchingReferralId: string

  constructor(message: string, matchingReferralId: string) {
    super(message)
    this.name = 'DuplicateReferralError'
    this.matchingReferralId = matchingReferralId
  }
}

const FIELD_LABELS: Record<string, string> = {
  referral_id: 'Referral ID',
  received_at: 'Received at',
  site: 'Site',
  source_channel: 'Source channel',
  patient_id: 'Patient ID',
  payer: 'Payer',
  plan: 'Plan',
  service_line: 'Service line',
  urgency: 'Urgency',
  referring_provider_id: 'Referring provider ID',
  referral_order_present_at_intake: 'Referral/order present at intake',
  clinical_notes_complete_at_intake: 'Clinical notes complete at intake',
  member_id_present_at_intake: 'Member ID present at intake',
  authorization_required: 'Authorization required',
  authorization_status: 'Authorization status',
  missing_information_at_intake: 'Missing information at intake',
  suspected_duplicate_at_intake: 'Suspected duplicate at intake',
  any_intake_issue_at_intake: 'Any intake issue at intake',
  initial_issue_category: 'Initial issue category',
  workflow_status: 'Workflow status',
  assigned_coordinator: 'Assigned coordinator',
  last_follow_up_date: 'Last follow-up date',
  days_open: 'Days open',
  next_action: 'Next action',
  ready_date: 'Ready date',
  days_to_ready: 'Days to ready',
  possible_match_referral_id: 'Possible match referral ID',
}

async function responseError(
  response: Response,
  action: 'load' | 'submit' | 'update',
): Promise<Error> {
  const subject = action === 'load' ? 'referrals' : 'the referral'
  const fallback = `Unable to ${action} ${subject} (status ${response.status}).`

  try {
    const body = (await response.json()) as ApiErrorBody
    if (typeof body.detail === 'string') return new Error(body.detail)
    if (
      body.detail &&
      !Array.isArray(body.detail) &&
      body.detail.code === 'duplicate_referral' &&
      body.detail.message &&
      body.detail.matching_referral_id
    ) {
      return new DuplicateReferralError(
        body.detail.message,
        body.detail.matching_referral_id,
      )
    }
    if (Array.isArray(body.detail)) {
      const message = body.detail
        .map((item) => {
          const field = String(item.loc?.at(-1) ?? '')
          const label = FIELD_LABELS[field]
          return label ? `${label}: ${item.msg ?? 'Invalid value'}` : item.msg
        })
        .filter(Boolean)
        .join(' ')
      if (message) return new Error(message)
    }
  } catch {
    return new Error(fallback)
  }

  return new Error(fallback)
}

export async function listReferrals(signal?: AbortSignal): Promise<ReferralRecord[]> {
  const response = await apiFetch(`/api/referrals`, { signal })
  if (!response.ok) throw await responseError(response, 'load')
  return (await response.json()) as ReferralRecord[]
}

export type StatusHistoryEntry = {
  audit_entry_id: string
  actor_user_id: string
  old_status: WorkflowStatus
  new_status: WorkflowStatus
  occurred_at: string
}

export async function listReferralHistory(
  referralId: string,
  signal?: AbortSignal,
): Promise<StatusHistoryEntry[]> {
  const response = await apiFetch(
    `/api/referrals/${encodeURIComponent(referralId)}/history`,
    { signal },
  )
  if (!response.ok) throw await responseError(response, 'load')
  return response.json()
}

export async function createReferral(
  referral: ReferralRecord,
  bypassDuplicateWarning = false,
): Promise<ReferralSubmission> {
  const query = bypassDuplicateWarning
    ? '?bypass_duplicate_warning=true'
    : ''
  const response = await apiFetch(`/api/referrals${query}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(referral),
  })
  if (!response.ok) throw await responseError(response, 'submit')
  return (await response.json()) as ReferralSubmission
}

export async function updateReferral(
  referralId: string,
  referral: ReferralRecord,
): Promise<ReferralRecord> {
  const response = await apiFetch(
    `/api/referrals/${encodeURIComponent(referralId)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(referral),
    },
  )
  if (!response.ok) throw await responseError(response, 'update')
  return (await response.json()) as ReferralRecord
}


export async function updateReferralStatus(
  referralId: string,
  workflowStatus: WorkflowStatus,
): Promise<ReferralRecord> {
  const response = await apiFetch(
    `/api/referrals/${encodeURIComponent(referralId)}/status`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workflow_status: workflowStatus }),
    },
  )
  if (!response.ok) throw await responseError(response, 'update')
  return response.json()
}
