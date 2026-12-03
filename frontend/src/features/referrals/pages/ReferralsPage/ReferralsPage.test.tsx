import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listReferralHistory, listReferrals, updateReferral, updateReferralStatus } from '../../api/referralsApi'
import { REFERRAL_FIXTURE } from '../../testFixtures'
import { ReferralsPage } from './ReferralsPage'

vi.mock('../../api/referralsApi', () => ({
  listReferralHistory: vi.fn(),
  listReferrals: vi.fn(),
  updateReferral: vi.fn(),
  updateReferralStatus: vi.fn(),
}))

// jsdom does not implement the native modal methods.
Object.defineProperties(HTMLDialogElement.prototype, {
  showModal: {
    value(this: HTMLDialogElement) { this.open = true },
    configurable: true,
  },
  close: {
    value(this: HTMLDialogElement) { this.open = false },
    configurable: true,
  },
})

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

  it('shows the referral status without editing controls for a viewer', async () => {
    listReferralsMock.mockResolvedValue([REFERRAL_FIXTURE])
    render(<ReferralsPage role="viewer" />)

    await screen.findByText('REF-1001')
    expect(screen.getByRole('cell', { name: 'Received' })).toBeVisible()
    expect(screen.queryByRole('button', { name: /Edit referral|Change status|View history/ })).not.toBeInTheDocument()
  })

  it('shows the status change, actor and date for a manager', async () => {
    listReferralsMock.mockResolvedValue([REFERRAL_FIXTURE])
    vi.mocked(listReferralHistory).mockResolvedValueOnce([{
      audit_entry_id: 'audit-1',
      actor_user_id: 'staff-1',
      old_status: 'Received',
      new_status: 'Scheduled',
      occurred_at: '2026-11-18T14:30:00Z',
    }])
    const user = userEvent.setup()
    render(<ReferralsPage role="manager" />)

    await user.click(await screen.findByRole('button', { name: 'View history for referral REF-1001' }))
    const history = within(screen.getByRole('dialog', { name: 'Status history for REF-1001' }))
    expect(await history.findByRole('cell', { name: 'staff-1' })).toBeVisible()
    expect(history.getByRole('cell', { name: 'Received' })).toBeVisible()
    expect(history.getByRole('cell', { name: 'Scheduled' })).toBeVisible()
    expect(history.getByRole('time')).toHaveAttribute('datetime', '2026-11-18T14:30:00Z')
    await user.click(history.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('lets a clinician save only the workflow status', async () => {
    listReferralsMock.mockResolvedValue([REFERRAL_FIXTURE])
    const statusMock = vi.mocked(updateReferralStatus)
    statusMock.mockResolvedValue({ ...REFERRAL_FIXTURE, workflow_status: 'Scheduled' })
    const user = userEvent.setup()
    render(<ReferralsPage role="clinician" />)

    await user.click(await screen.findByRole('button', { name: 'Change status for referral REF-1001' }))
    const drawer = within(screen.getByRole('dialog'))
    expect(drawer.queryByRole('textbox', { name: /Site/ })).not.toBeInTheDocument()
    await user.selectOptions(drawer.getByRole('combobox', { name: 'Workflow status' }), 'Scheduled')
    await user.click(drawer.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('cell', { name: 'Scheduled' })).toBeVisible()
    expect(statusMock).toHaveBeenCalledWith('REF-1001', 'Scheduled')
    expect(updateReferralMock).not.toHaveBeenCalled()
  })

  it.each(['coordinator', 'admin'] as const)('lets a %s edit a referral and updates the row', async (role) => {
    const updatedReferral = { ...REFERRAL_FIXTURE, site: 'East Clinic' }
    listReferralsMock.mockResolvedValue([REFERRAL_FIXTURE])
    updateReferralMock.mockResolvedValue(updatedReferral)
    const user = userEvent.setup()
    render(<ReferralsPage role={role} />)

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
