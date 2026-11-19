import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listReferrals, updateReferral } from '../../api/referralsApi'
import { REFERRAL_FIXTURE } from '../../testFixtures'
import { ReferralsPage } from './ReferralsPage'

vi.mock('../../api/referralsApi', () => ({
  listReferrals: vi.fn(),
  updateReferral: vi.fn(),
}))

const listReferralsMock = vi.mocked(listReferrals)
const updateReferralMock = vi.mocked(updateReferral)

describe('ReferralsPage', () => {
  beforeEach(() => {
    listReferralsMock.mockReset()
    updateReferralMock.mockReset()
  })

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

  it('opens the drawer and replaces a row after a successful edit', async () => {
    const updatedReferral = { ...REFERRAL_FIXTURE, site: 'East Clinic' }
    listReferralsMock.mockResolvedValue([REFERRAL_FIXTURE])
    updateReferralMock.mockResolvedValue(updatedReferral)
    const user = userEvent.setup()
    render(<ReferralsPage />)

    await screen.findByText('REF-1001')
    await user.click(
      screen.getByRole('button', { name: 'Edit referral REF-1001' }),
    )
    const drawer = screen.getByRole('dialog', { name: 'Edit REF-1001' })
    const site = within(drawer).getByRole('textbox', { name: /Site/ })
    await user.clear(site)
    await user.type(site, 'East Clinic')
    await user.click(within(drawer).getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('East Clinic')).toBeVisible()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Referral REF-1001 was updated.',
    )
  })

  it('closes the drawer without changing the table when editing is cancelled', async () => {
    listReferralsMock.mockResolvedValue([REFERRAL_FIXTURE])
    const user = userEvent.setup()
    render(<ReferralsPage />)

    await screen.findByText('REF-1001')
    await user.click(
      screen.getByRole('button', { name: 'Edit referral REF-1001' }),
    )
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText('North Clinic')).toBeVisible()
    expect(updateReferralMock).not.toHaveBeenCalled()
  })
})
