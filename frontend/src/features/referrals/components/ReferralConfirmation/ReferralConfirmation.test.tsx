import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SUBMISSION_FIXTURE } from '../../testFixtures'
import { ReferralConfirmation } from './ReferralConfirmation'

describe('ReferralConfirmation', () => {
  it('shows submission and Discord status and can reset', async () => {
    const onReset = vi.fn()
    render(
      <ReferralConfirmation onReset={onReset} referral={SUBMISSION_FIXTURE} />,
    )

    expect(screen.getByText('REF-1001')).toBeVisible()
    expect(screen.getByText('Discord notified')).toBeVisible()
    await userEvent.setup().click(
      screen.getByRole('button', { name: 'Enter another referral' }),
    )
    expect(onReset).toHaveBeenCalledOnce()
  })

  it('announces the notification fallback as an alert', () => {
    render(
      <ReferralConfirmation
        onReset={vi.fn()}
        referral={{
          ...SUBMISSION_FIXTURE,
          notification_status: 'fallback',
          notification_message: 'Discord is unavailable.',
        }}
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Notification fallbackDiscord is unavailable.',
    )
  })
})
