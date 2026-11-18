import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listReferrals } from '../../api/referralsApi'
import { REFERRAL_FIXTURE } from '../../testFixtures'
import { ReferralsPage } from './ReferralsPage'

vi.mock('../../api/referralsApi', () => ({ listReferrals: vi.fn() }))

const listReferralsMock = vi.mocked(listReferrals)

describe('ReferralsPage', () => {
  beforeEach(() => listReferralsMock.mockReset())

  it('loads and filters referrals without putting page logic in App', async () => {
    listReferralsMock.mockResolvedValue([
      REFERRAL_FIXTURE,
      {
        ...REFERRAL_FIXTURE,
        referral_id: 'REF-2002',
        patient_id: 'PAT-9002',
        site: 'South Clinic',
        workflow_status: 'Scheduled',
      },
    ])
    const user = userEvent.setup()
    render(<ReferralsPage />)

    expect(screen.getByText('Loading referrals…')).toBeVisible()
    await screen.findByText('REF-1001')
    expect(screen.getByText('REF-2002')).toBeVisible()

    await user.type(screen.getByRole('searchbox'), 'South')
    expect(screen.queryByText('REF-1001')).not.toBeInTheDocument()
    expect(screen.getByText('REF-2002')).toBeVisible()

    await user.clear(screen.getByRole('searchbox'))
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Workflow status' }),
      'Received',
    )
    expect(screen.getByText('REF-1001')).toBeVisible()
    expect(screen.queryByText('REF-2002')).not.toBeInTheDocument()
  })

})
