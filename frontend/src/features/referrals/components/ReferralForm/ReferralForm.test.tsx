import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ReferralForm } from './ReferralForm'

describe('ReferralForm', () => {
  it('groups all 27 workbook fields into focused sections', () => {
    const { container } = render(<ReferralForm onSubmitted={vi.fn()} />)

    expect(screen.getByRole('heading', { name: 'Referral identification' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Coverage & requested care' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Intake checks' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Workflow & follow-up' })).toBeVisible()
    expect(container.querySelectorAll('input, select')).toHaveLength(27)
  })
})
