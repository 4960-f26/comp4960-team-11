import { describe, expect, it } from 'vitest'
import { EMPTY_REFERRAL_FORM, formValuesToPayload } from './referral'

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
})
