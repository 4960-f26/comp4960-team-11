import { describe, expect, it } from 'vitest'
import { REFERRAL_FIXTURE } from '../testFixtures'
import {
  EMPTY_REFERRAL_FORM,
  formValuesToPayload,
  referralToFormValues,
} from './referral'

describe('formValuesToPayload', () => {
  it('maps form names, numeric values, and optional values to the API schema', () => {
    const payload = formValuesToPayload({
      ...EMPTY_REFERRAL_FORM,
      referralId: 'REF-5000',
      receivedAt: '2026-11-18T09:30',
      daysOpen: '4',
      daysToReady: '2',
      assignedCoordinator: '',
    })

    expect(payload).toEqual(
      expect.objectContaining({
        referral_id: 'REF-5000',
        received_at: new Date('2026-11-18T09:30').toISOString(),
        days_open: 4,
        days_to_ready: 2,
        assigned_coordinator: null,
      }),
    )
  })

  it('maps an existing referral into editable form values', () => {
    const values = referralToFormValues(REFERRAL_FIXTURE)

    expect(values).toEqual(
      expect.objectContaining({
        referralId: 'REF-1001',
        site: 'North Clinic',
        daysOpen: '0',
        assignedCoordinator: '',
      }),
    )
    expect(formValuesToPayload(values)).toEqual(REFERRAL_FIXTURE)
  })

  it('normalizes blank optional form fields to null', () => {
    const payload = formValuesToPayload({
      ...EMPTY_REFERRAL_FORM,
      referralId: 'REF-5001',
      receivedAt: '2026-11-18T09:30',
      assignedCoordinator: '',
      lastFollowUpDate: '',
      nextAction: '',
      readyDate: '',
      daysToReady: '',
      possibleMatchReferralId: '',
    })

    expect(payload).toEqual(
      expect.objectContaining({
        assigned_coordinator: null,
        last_follow_up_date: null,
        next_action: null,
        ready_date: null,
        days_to_ready: null,
        possible_match_referral_id: null,
      }),
    )
  })

  it('preserves optional values while converting a referral for editing', () => {
    const values = referralToFormValues({
      ...REFERRAL_FIXTURE,
      assigned_coordinator: 'Coordinator A',
      last_follow_up_date: '2026-11-17',
      days_to_ready: 3,
      possible_match_referral_id: 'REF-0999',
    })

    expect(values).toEqual(
      expect.objectContaining({
        assignedCoordinator: 'Coordinator A',
        lastFollowUpDate: '2026-11-17',
        daysToReady: '3',
        possibleMatchReferralId: 'REF-0999',
      }),
    )
  })
})
