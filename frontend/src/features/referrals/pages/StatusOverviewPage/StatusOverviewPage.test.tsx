import { render, screen } from '@testing-library/react'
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

  it('shows an explicit error when referral statuses cannot be loaded', async () => {
    listReferralsMock.mockRejectedValue(new Error('Service unavailable'))

    render(<StatusOverviewPage showMonthlyReport />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Service unavailable')
    expect(screen.queryByRole('heading', { name: 'Monthly status report' })).not.toBeInTheDocument()
  })
})
