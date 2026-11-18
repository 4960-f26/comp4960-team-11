import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { REFERRAL_FIXTURE } from '../../testFixtures'
import { REFERRAL_COLUMNS, ReferralsTable } from './ReferralsTable'

describe('ReferralsTable', () => {
  it('renders every workbook column and formats record values', () => {
    render(<ReferralsTable referrals={[REFERRAL_FIXTURE]} />)

    expect(screen.getAllByRole('columnheader')).toHaveLength(27)
    for (const column of REFERRAL_COLUMNS) {
      expect(screen.getByRole('columnheader', { name: column.label })).toBeVisible()
    }

    const dataRow = screen.getAllByRole('row')[1]
    expect(within(dataRow).getByText('REF-1001')).toBeVisible()
    expect(within(dataRow).getByText('North Clinic')).toBeVisible()
    expect(within(dataRow).getAllByText('Yes')).not.toHaveLength(0)
    expect(within(dataRow).getAllByText('No')).not.toHaveLength(0)
    expect(within(dataRow).getAllByText('—')).not.toHaveLength(0)
  })

  it('shows a useful empty state', () => {
    render(<ReferralsTable referrals={[]} />)
    expect(screen.getByText('No referrals match these filters.')).toBeVisible()
  })
})
