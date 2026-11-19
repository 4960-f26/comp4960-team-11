import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DuplicateReferralWarning } from './DuplicateReferralWarning'

describe('DuplicateReferralWarning', () => {
  it('identifies the match and requires an explicit bypass', async () => {
    const user = userEvent.setup()
    const onBypass = vi.fn()
    const onCancel = vi.fn()
    render(
      <DuplicateReferralWarning
        isSubmitting={false}
        matchingReferralId="CC-2026-0001"
        onBypass={onBypass}
        onCancel={onCancel}
      />,
    )

    expect(screen.getByRole('alertdialog')).toHaveTextContent('CC-2026-0001')
    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      'notifies coordinators in Discord',
    )

    await user.click(screen.getByRole('button', { name: 'Submit anyway' }))
    expect(onBypass).toHaveBeenCalledOnce()
    expect(onCancel).not.toHaveBeenCalled()
  })
})
