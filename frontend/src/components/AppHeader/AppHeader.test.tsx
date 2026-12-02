import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AppHeader } from './AppHeader'

describe('AppHeader', () => {
  it('marks the active navigation destination', () => {
    render(<AppHeader activePage="referrals" />)

    expect(screen.getByRole('link', { name: 'All referrals' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('link', { name: 'Status overview' })).not.toHaveAttribute(
      'aria-current',
    )
    expect(screen.getByRole('link', { name: 'New referral' })).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('marks the status overview destination as active', () => {
    render(<AppHeader activePage="statusOverview" />)

    expect(screen.getByRole('link', { name: 'Status overview' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })
})
