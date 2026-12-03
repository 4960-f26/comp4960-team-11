import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listReferrals } from '../../api/referralsApi'
import { REFERRAL_FIXTURE } from '../../testFixtures'
import { StatusOverviewPage } from './StatusOverviewPage'

vi.mock('../../api/referralsApi', () => ({
  listReferrals: vi.fn(),
}))

const listReferralsMock = vi.mocked(listReferrals)

describe('StatusOverviewPage', () => {
  beforeEach(() => {
    listReferralsMock.mockReset()
  })

  it('counts each open workflow status and excludes closed complete referrals', async () => {
    listReferralsMock.mockResolvedValue([
      { ...REFERRAL_FIXTURE, days_open: 4 },
      { ...REFERRAL_FIXTURE, referral_id: 'REF-1002', days_open: 11 },
      {
        ...REFERRAL_FIXTURE,
        referral_id: 'REF-1003',
        workflow_status: 'Scheduled',
        days_open: 20,
      },
      {
        ...REFERRAL_FIXTURE,
        referral_id: 'REF-1004',
        workflow_status: 'Closed Complete',
        days_open: 99,
      },
    ])

    render(<StatusOverviewPage />)

    expect(
      await screen.findByText('2', { selector: '.status-count-card p' }),
    ).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Received' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Scheduled' })).toBeVisible()
    expect(screen.getByText('11 days')).toBeVisible()
    expect(screen.getByText('20 days')).toBeVisible()
    expect(screen.getAllByText('No referrals')).toHaveLength(4)
    expect(
      screen.queryByRole('heading', { name: 'Closed Complete' }),
    ).not.toBeInTheDocument()
    expect(screen.getByText('3', { selector: '.record-count strong' })).toBeVisible()
    expect(
      screen.getByText(
        'Closed Complete referrals are excluded from this overview.',
      ),
    ).toBeVisible()
  })

  it('shows urgency and next action and removes completed referrals after refresh', async () => {
    listReferralsMock.mockResolvedValueOnce([{ ...REFERRAL_FIXTURE, urgency: 'Urgent', days_open: 12 }])
    listReferralsMock.mockResolvedValueOnce([{ ...REFERRAL_FIXTURE, workflow_status: 'Closed Complete' }])
    const user = userEvent.setup()
    render(<StatusOverviewPage />)

    const list = within(await screen.findByRole('region', { name: 'Referrals needing attention' }))
    expect(list.getByRole('rowheader', { name: 'REF-1001' })).toBeVisible()
    expect(list.getByRole('cell', { name: 'Urgent' })).toBeVisible()
    expect(list.getByRole('cell', { name: '12' })).toBeVisible()
    expect(list.getByRole('cell', { name: 'Review intake' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Refresh referrals' }))
    expect(await screen.findByText('No open referrals for the selected clinics.')).toBeVisible()
    expect(screen.queryByText('REF-1001')).not.toBeInTheDocument()
  })

  it('shows an explicit error when referral statuses cannot be loaded', async () => {
    listReferralsMock.mockRejectedValue(new Error('Service unavailable'))

    render(<StatusOverviewPage showMonthlyReport />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Service unavailable')
    expect(screen.queryByRole('heading', { name: 'Monthly status report' })).not.toBeInTheDocument()
  })
})
