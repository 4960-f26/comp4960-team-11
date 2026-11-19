import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createReferral,
  DuplicateReferralError,
} from '../../api/referralsApi'
import { SUBMISSION_FIXTURE } from '../../testFixtures'
import { ReferralForm } from './ReferralForm'

vi.mock('../../api/referralsApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/referralsApi')>()
  return { ...actual, createReferral: vi.fn() }
})

const createReferralMock = vi.mocked(createReferral)

describe('ReferralForm', () => {
  afterEach(() => vi.clearAllMocks())

  it('groups all 27 workbook fields into focused sections', () => {
    const { container } = render(<ReferralForm onSubmitted={vi.fn()} />)

    expect(screen.getByRole('heading', { name: 'Referral identification' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Coverage & requested care' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Intake checks' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Workflow & follow-up' })).toBeVisible()
    expect(container.querySelectorAll('input, select')).toHaveLength(27)
  })

  it('requires an explicit bypass before submitting a duplicate', async () => {
    const user = userEvent.setup()
    const onSubmitted = vi.fn()
    createReferralMock
      .mockRejectedValueOnce(
        new DuplicateReferralError(
          'A referral with matching critical fields already exists.',
          'CC-2026-0001',
        ),
      )
      .mockResolvedValueOnce(SUBMISSION_FIXTURE)
    const { container } = render(<ReferralForm onSubmitted={onSubmitted} />)
    fireEvent.change(screen.getByLabelText(/Received at/), {
      target: { value: '2026-08-04T12:00' },
    })

    fireEvent.submit(container.querySelector('form')!)

    expect(await screen.findByRole('alertdialog')).toHaveTextContent(
      'CC-2026-0001',
    )
    expect(onSubmitted).not.toHaveBeenCalled()
    expect(createReferralMock).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: 'Submit anyway' }))

    await waitFor(() =>
      expect(onSubmitted).toHaveBeenCalledWith(SUBMISSION_FIXTURE),
    )
    expect(createReferralMock).toHaveBeenCalledTimes(2)
    expect(createReferralMock.mock.calls[1][1]).toBe(true)
  })
})
