import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ReferralFilters } from './ReferralFilters'

describe('ReferralFilters', () => {
  it('reports search and status changes', async () => {
    const onSearchChange = vi.fn()
    const onStatusChange = vi.fn()
    const user = userEvent.setup()
    render(
      <ReferralFilters
        onSearchChange={onSearchChange}
        onStatusChange={onStatusChange}
        search=""
        status=""
        statuses={['Received', 'Scheduled']}
      />,
    )

    await user.type(screen.getByRole('searchbox'), 'REF-10')
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Workflow status' }),
      'Scheduled',
    )

    expect(onSearchChange).toHaveBeenLastCalledWith('0')
    expect(onStatusChange).toHaveBeenCalledWith('Scheduled')
  })
})
