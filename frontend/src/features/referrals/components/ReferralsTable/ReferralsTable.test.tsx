import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { REFERRAL_FIXTURE } from '../../testFixtures'
import { REFERRAL_COLUMNS, ReferralsTable } from './ReferralsTable'

describe('ReferralsTable', () => {
  it('renders every workbook column and formats record values', () => {
    render(<ReferralsTable onEdit={vi.fn()} referrals={[REFERRAL_FIXTURE]} />)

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
    render(<ReferralsTable onEdit={vi.fn()} referrals={[]} />)
    expect(screen.getByText('No referrals match these filters.')).toBeVisible()
  })

  it('opens the selected referral from the pinned column button', async () => {
    const onEdit = vi.fn()
    render(<ReferralsTable onEdit={onEdit} referrals={[REFERRAL_FIXTURE]} />)

    await userEvent.setup().click(
      screen.getByRole('button', { name: 'Edit referral REF-1001' }),
    )
    expect(onEdit).toHaveBeenCalledOnce()
    expect(onEdit).toHaveBeenCalledWith(REFERRAL_FIXTURE)
  })

  it('also opens the referral when its row is clicked', async () => {
    const onEdit = vi.fn()
    render(<ReferralsTable onEdit={onEdit} referrals={[REFERRAL_FIXTURE]} />)

    await userEvent.setup().click(screen.getAllByRole('row')[1])
    expect(onEdit).toHaveBeenCalledWith(REFERRAL_FIXTURE)
  })

  it('opens a focused row with the Enter key', async () => {
    const onEdit = vi.fn()
    render(<ReferralsTable onEdit={onEdit} referrals={[REFERRAL_FIXTURE]} />)
    const row = screen.getAllByRole('row')[1]
    row.focus()

    await userEvent.setup().keyboard('{Enter}')

    expect(onEdit).toHaveBeenCalledWith(REFERRAL_FIXTURE)
  })

  it('does not open a focused row for unrelated keys', async () => {
    const onEdit = vi.fn()
    render(<ReferralsTable onEdit={onEdit} referrals={[REFERRAL_FIXTURE]} />)
    const row = screen.getAllByRole('row')[1]
    row.focus()

    await userEvent.setup().keyboard('{ArrowDown}')

    expect(onEdit).not.toHaveBeenCalled()
  })

  it('passes the referral belonging to the selected edit button', async () => {
    const secondReferral = {
      ...REFERRAL_FIXTURE,
      referral_id: 'REF-2002',
      patient_id: 'PAT-2002',
    }
    const onEdit = vi.fn()
    render(
      <ReferralsTable
        onEdit={onEdit}
        referrals={[REFERRAL_FIXTURE, secondReferral]}
      />,
    )

    await userEvent.setup().click(
      screen.getByRole('button', { name: 'Edit referral REF-2002' }),
    )

    expect(onEdit).toHaveBeenCalledOnce()
    expect(onEdit).toHaveBeenCalledWith(secondReferral)
  })
})
