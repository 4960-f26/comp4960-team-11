export type Urgency = 'Routine' | 'Urgent'

export type WorkflowStatus =
  | 'Received'
  | 'Awaiting Authorization'
  | 'Closed Complete'
  | 'Duplicate Review'
  | 'Needs Information'
  | 'Ready to Schedule'
  | 'Scheduled'

export type ReferralRecord = {
  referral_id: string
  received_at: string
  site: string
  source_channel: string
  patient_id: string
  payer: string
  plan: string
  service_line: string
  urgency: Urgency
  referring_provider_id: string
  referral_order_present_at_intake: boolean
  clinical_notes_complete_at_intake: boolean
  member_id_present_at_intake: boolean
  authorization_required: boolean
  authorization_status: string
  missing_information_at_intake: boolean
  suspected_duplicate_at_intake: boolean
  any_intake_issue_at_intake: boolean
  initial_issue_category: string
  workflow_status: WorkflowStatus
  assigned_coordinator: string | null
  last_follow_up_date: string | null
  days_open: number
  next_action: string | null
  ready_date: string | null
  days_to_ready: number | null
  possible_match_referral_id: string | null
}

export type ReferralSubmission = ReferralRecord & {
  notification_status: 'sent' | 'fallback'
  notification_message: string
}

export type ReferralFormValues = {
  referralId: string
  receivedAt: string
  site: string
  sourceChannel: string
  patientId: string
  payer: string
  plan: string
  serviceLine: string
  urgency: Urgency
  referringProviderId: string
  referralOrderPresentAtIntake: boolean
  clinicalNotesCompleteAtIntake: boolean
  memberIdPresentAtIntake: boolean
  authorizationRequired: boolean
  authorizationStatus: string
  missingInformationAtIntake: boolean
  suspectedDuplicateAtIntake: boolean
  anyIntakeIssueAtIntake: boolean
  initialIssueCategory: string
  workflowStatus: WorkflowStatus
  assignedCoordinator: string
  lastFollowUpDate: string
  daysOpen: string
  nextAction: string
  readyDate: string
  daysToReady: string
  possibleMatchReferralId: string
}

export const EMPTY_REFERRAL_FORM: ReferralFormValues = {
  referralId: '',
  receivedAt: '',
  site: '',
  sourceChannel: '',
  patientId: '',
  payer: '',
  plan: '',
  serviceLine: '',
  urgency: 'Routine',
  referringProviderId: '',
  referralOrderPresentAtIntake: true,
  clinicalNotesCompleteAtIntake: true,
  memberIdPresentAtIntake: true,
  authorizationRequired: false,
  authorizationStatus: 'Not Required',
  missingInformationAtIntake: false,
  suspectedDuplicateAtIntake: false,
  anyIntakeIssueAtIntake: false,
  initialIssueCategory: 'No issue',
  workflowStatus: 'Received',
  assignedCoordinator: '',
  lastFollowUpDate: '',
  daysOpen: '0',
  nextAction: '',
  readyDate: '',
  daysToReady: '',
  possibleMatchReferralId: '',
}

export const WORKFLOW_STATUSES: WorkflowStatus[] = [
  'Received',
  'Awaiting Authorization',
  'Closed Complete',
  'Duplicate Review',
  'Needs Information',
  'Ready to Schedule',
  'Scheduled',
]

export function formValuesToPayload(values: ReferralFormValues): ReferralRecord {
  return {
    referral_id: values.referralId,
    received_at: new Date(values.receivedAt).toISOString(),
    site: values.site,
    source_channel: values.sourceChannel,
    patient_id: values.patientId,
    payer: values.payer,
    plan: values.plan,
    service_line: values.serviceLine,
    urgency: values.urgency,
    referring_provider_id: values.referringProviderId,
    referral_order_present_at_intake: values.referralOrderPresentAtIntake,
    clinical_notes_complete_at_intake: values.clinicalNotesCompleteAtIntake,
    member_id_present_at_intake: values.memberIdPresentAtIntake,
    authorization_required: values.authorizationRequired,
    authorization_status: values.authorizationStatus,
    missing_information_at_intake: values.missingInformationAtIntake,
    suspected_duplicate_at_intake: values.suspectedDuplicateAtIntake,
    any_intake_issue_at_intake: values.anyIntakeIssueAtIntake,
    initial_issue_category: values.initialIssueCategory,
    workflow_status: values.workflowStatus,
    assigned_coordinator: values.assignedCoordinator || null,
    last_follow_up_date: values.lastFollowUpDate || null,
    days_open: Number(values.daysOpen),
    next_action: values.nextAction || null,
    ready_date: values.readyDate || null,
    days_to_ready: values.daysToReady ? Number(values.daysToReady) : null,
    possible_match_referral_id: values.possibleMatchReferralId || null,
  }
}

function toLocalDateTime(value: string): string {
  const date = new Date(value)
  const localTime = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return localTime.toISOString().slice(0, 16)
}

export function referralToFormValues(
  referral: ReferralRecord,
): ReferralFormValues {
  return {
    referralId: referral.referral_id,
    receivedAt: toLocalDateTime(referral.received_at),
    site: referral.site,
    sourceChannel: referral.source_channel,
    patientId: referral.patient_id,
    payer: referral.payer,
    plan: referral.plan,
    serviceLine: referral.service_line,
    urgency: referral.urgency,
    referringProviderId: referral.referring_provider_id,
    referralOrderPresentAtIntake: referral.referral_order_present_at_intake,
    clinicalNotesCompleteAtIntake: referral.clinical_notes_complete_at_intake,
    memberIdPresentAtIntake: referral.member_id_present_at_intake,
    authorizationRequired: referral.authorization_required,
    authorizationStatus: referral.authorization_status,
    missingInformationAtIntake: referral.missing_information_at_intake,
    suspectedDuplicateAtIntake: referral.suspected_duplicate_at_intake,
    anyIntakeIssueAtIntake: referral.any_intake_issue_at_intake,
    initialIssueCategory: referral.initial_issue_category,
    workflowStatus: referral.workflow_status,
    assignedCoordinator: referral.assigned_coordinator ?? '',
    lastFollowUpDate: referral.last_follow_up_date ?? '',
    daysOpen: String(referral.days_open),
    nextAction: referral.next_action ?? '',
    readyDate: referral.ready_date ?? '',
    daysToReady:
      referral.days_to_ready === null ? '' : String(referral.days_to_ready),
    possibleMatchReferralId: referral.possible_match_referral_id ?? '',
  }
}
