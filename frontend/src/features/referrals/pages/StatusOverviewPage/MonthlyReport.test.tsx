import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { REFERRAL_FIXTURE } from '../../testFixtures'
import { MonthlyReport } from './MonthlyReport'

it('includes zero-count clinics and drills into only matching rows within the UTC month', async () => {
  const user = userEvent.setup()
  render(<MonthlyReport referrals={[
    { ...REFERRAL_FIXTURE, site: 'North', received_at: '2026-12-01T00:30:00+01:00' },
    { ...REFERRAL_FIXTURE, site: 'North', referral_id: 'OTHER-MONTH', received_at: '2026-12-01T00:00:00Z' },
  ]} />)

  fireEvent.change(screen.getByLabelText('Received month (UTC)'), { target: { value: '2026-11' } })
  expect(screen.queryByRole('table')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Run report' }))

  expect(screen.getByRole('table')).toHaveAccessibleName(/2026-11/)
  for (const site of ['Central', 'South']) {
    const row = screen.getByRole('row', { name: new RegExp(site) })
    expect(within(row).getAllByRole('cell').every((cell) => cell.textContent === '0')).toBe(true)
  }

  await user.click(screen.getByRole('button', { name: 'North, Received: 1 referral' }))
  expect(screen.getByText(/REF-1001/)).toBeVisible()
  expect(screen.queryByText(/OTHER-MONTH/)).not.toBeInTheDocument()

  await user.selectOptions(screen.getByRole('combobox', { name: 'Clinic' }), 'South')
  await user.click(screen.getByRole('button', { name: 'Run report' }))
  expect(screen.queryByRole('rowheader', { name: 'North' })).not.toBeInTheDocument()
  expect(screen.queryByText(/REF-1001/)).not.toBeInTheDocument()
})
