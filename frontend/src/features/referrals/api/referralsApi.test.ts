import { afterEach, describe, expect, it, vi } from 'vitest'
import { REFERRAL_FIXTURE, SUBMISSION_FIXTURE } from '../testFixtures'
import { createReferral, listReferrals } from './referralsApi'

describe('referralsApi', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('loads the referrals collection', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([REFERRAL_FIXTURE]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(listReferrals()).resolves.toEqual([REFERRAL_FIXTURE])
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8000/api/referrals',
      { signal: undefined },
    )
  })

  it('submits a referral as JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(SUBMISSION_FIXTURE), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(createReferral(REFERRAL_FIXTURE)).resolves.toEqual(
      SUBMISSION_FIXTURE,
    )
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8000/api/referrals',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(REFERRAL_FIXTURE),
      }),
    )
  })

  it('turns validation details into readable field errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            detail: [
              { loc: ['body', 'referral_id'], msg: 'Field required' },
            ],
          }),
          { status: 422, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    )

    await expect(createReferral(REFERRAL_FIXTURE)).rejects.toThrow(
      'Referral ID: Field required',
    )
  })
})
