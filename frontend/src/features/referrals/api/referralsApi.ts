import type {
  ReferralRecord,
  ReferralSubmission,
} from '../model/referral'

type ApiErrorBody = {
  detail?: string | Array<{ loc?: Array<string | number>; msg?: string }>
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

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

async function responseError(
  response: Response,
  action: 'load' | 'submit',
): Promise<Error> {
  const fallback = `Unable to ${action} referrals (status ${response.status}).`

  try {
    const body = (await response.json()) as ApiErrorBody
    if (typeof body.detail === 'string') return new Error(body.detail)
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
  const response = await fetch(`${API_URL}/api/referrals`, { signal })
  if (!response.ok) throw await responseError(response, 'load')
  return (await response.json()) as ReferralRecord[]
}

export async function createReferral(
  referral: ReferralRecord,
): Promise<ReferralSubmission> {
  const response = await fetch(`${API_URL}/api/referrals`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(referral),
  })
  if (!response.ok) throw await responseError(response, 'submit')
  return (await response.json()) as ReferralSubmission
}
