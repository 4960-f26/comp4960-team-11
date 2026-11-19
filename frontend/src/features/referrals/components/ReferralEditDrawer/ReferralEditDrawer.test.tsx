import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { updateReferral } from '../../api/referralsApi'
import { REFERRAL_FIXTURE } from '../../testFixtures'
import { ReferralEditDrawer } from './ReferralEditDrawer'

vi.mock('../../api/referralsApi', () => ({ updateReferral: vi.fn() }))

const updateReferralMock = vi.mocked(updateReferral)

describe('ReferralEditDrawer', () => {
  beforeEach(() => updateReferralMock.mockReset())

  it('edits one referral and submits all fields to the API', async () => {
    const updatedReferral = { ...REFERRAL_FIXTURE, site: 'East Clinic' }
    updateReferralMock.mockResolvedValue(updatedReferral)
    const onSaved = vi.fn()
    const user = userEvent.setup()
    render(
      <ReferralEditDrawer
        onClose={vi.fn()}
        onSaved={onSaved}
        referral={REFERRAL_FIXTURE}
      />,
    )

    const drawer = screen.getByRole('dialog', { name: 'Edit REF-1001' })
    expect(within(drawer).getByLabelText(/Referral ID/)).toHaveAttribute(
      'readonly',
    )
    expect(drawer.querySelectorAll('input, select')).toHaveLength(27)

    const site = within(drawer).getByRole('textbox', { name: /Site/ })
    await user.clear(site)
    await user.type(site, 'East Clinic')
    await user.click(within(drawer).getByRole('button', { name: 'Save changes' }))

    expect(updateReferralMock).toHaveBeenCalledWith(
      'REF-1001',
      expect.objectContaining({ referral_id: 'REF-1001', site: 'East Clinic' }),
    )
    expect(onSaved).toHaveBeenCalledWith(updatedReferral)
  })

  it('closes when the user presses Escape', async () => {
    const onClose = vi.fn()
    render(
      <ReferralEditDrawer
        onClose={onClose}
        onSaved={vi.fn()}
        referral={REFERRAL_FIXTURE}
      />,
    )

    await userEvent.setup().keyboard('{Escape}')

    expect(onClose).toHaveBeenCalledOnce()
  })

  it.each([
    ['Close referral editor'],
    ['Cancel'],
  ])('closes from the %s control', async (accessibleName) => {
    const onClose = vi.fn()
    render(
      <ReferralEditDrawer
        onClose={onClose}
        onSaved={vi.fn()}
        referral={REFERRAL_FIXTURE}
      />,
    )

    await userEvent.setup().click(
      screen.getByRole('button', { name: accessibleName }),
    )

    expect(onClose).toHaveBeenCalledOnce()
  })

  it('closes when the backdrop is clicked', () => {
    const onClose = vi.fn()
    render(
      <ReferralEditDrawer
        onClose={onClose}
        onSaved={vi.fn()}
        referral={REFERRAL_FIXTURE}
      />,
    )

    const backdrop = screen.getByRole('dialog').parentElement
    expect(backdrop).not.toBeNull()
    fireEvent.mouseDown(backdrop!)

    expect(onClose).toHaveBeenCalledOnce()
  })

  it('disables dismissal controls while an update is pending', async () => {
    let resolveUpdate: (referral: typeof REFERRAL_FIXTURE) => void = () => undefined
    updateReferralMock.mockReturnValue(
      new Promise((resolve) => {
        resolveUpdate = resolve
      }),
    )
    const onSaved = vi.fn()
    render(
      <ReferralEditDrawer
        onClose={vi.fn()}
        onSaved={onSaved}
        referral={REFERRAL_FIXTURE}
      />,
    )

    await userEvent.setup().click(
      screen.getByRole('button', { name: 'Save changes' }),
    )

    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Close referral editor' }),
    ).toBeDisabled()

    await act(async () => resolveUpdate(REFERRAL_FIXTURE))
    expect(onSaved).toHaveBeenCalledWith(REFERRAL_FIXTURE)
  })

  it('locks page scrolling only while the drawer is mounted', () => {
    document.body.style.overflow = 'auto'
    const { unmount } = render(
      <ReferralEditDrawer
        onClose={vi.fn()}
        onSaved={vi.fn()}
        referral={REFERRAL_FIXTURE}
      />,
    )

    expect(document.body.style.overflow).toBe('hidden')
    unmount()
    expect(document.body.style.overflow).toBe('auto')
    document.body.style.overflow = ''
  })
})
