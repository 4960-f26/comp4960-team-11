import type { ReferralRecord, ReferralSubmission } from './model/referral'

export const REFERRAL_FIXTURE: ReferralRecord = {
  referral_id: 'REF-1001',
  received_at: '2026-11-18T14:30:00.000Z',
  site: 'North Clinic',
  source_channel: 'Fax',
  patient_id: 'PAT-2001',
  payer: 'Example Health',
  plan: 'Example Gold',
  service_line: 'Cardiology',
  urgency: 'Routine',
  referring_provider_id: 'PROV-3001',
  referral_order_present_at_intake: true,
  clinical_notes_complete_at_intake: false,
  member_id_present_at_intake: true,
  authorization_required: false,
  authorization_status: 'Not Required',
  missing_information_at_intake: false,
  suspected_duplicate_at_intake: false,
  any_intake_issue_at_intake: false,
  initial_issue_category: 'No issue',
  workflow_status: 'Received',
  assigned_coordinator: null,
  last_follow_up_date: null,
  days_open: 0,
  next_action: 'Review intake',
  ready_date: null,
  days_to_ready: null,
  possible_match_referral_id: null,
}

export const SUBMISSION_FIXTURE: ReferralSubmission = {
  ...REFERRAL_FIXTURE,
  notification_status: 'sent',
  notification_message: 'Discord notification sent.',
}
