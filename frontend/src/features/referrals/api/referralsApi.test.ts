import { afterEach, describe, expect, it, vi } from 'vitest'
import { REFERRAL_FIXTURE, SUBMISSION_FIXTURE } from '../testFixtures'
import {
  createReferral,
  DuplicateReferralError,
  listReferrals,
  resolveApiUrl,
  updateReferral,
} from './referralsApi'

describe('referralsApi', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('uses same-origin API routes in production when no URL is configured', () => {
    expect(resolveApiUrl(undefined, false)).toBe('')
  })

  it('uses the local FastAPI server during Vite development', () => {
    expect(resolveApiUrl(undefined, true)).toBe('http://localhost:8000')
  })

  it('honors explicit URLs, including an empty same-origin URL', () => {
    expect(resolveApiUrl('', false)).toBe('')
    expect(resolveApiUrl('https://api.example.test', false)).toBe(
      'https://api.example.test',
    )
  })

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
      { signal: undefined, credentials: 'include' },
    )
  })

  it('passes an abort signal while loading referrals', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)
    const controller = new AbortController()

    await listReferrals(controller.signal)

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8000/api/referrals',
      { signal: controller.signal, credentials: 'include' },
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

  it('returns a typed warning when a duplicate is detected', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            detail: {
              code: 'duplicate_referral',
              message: 'A referral with matching critical fields already exists.',
              matching_referral_id: 'CC-2026-0001',
            },
          }),
          { status: 409, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    )

    const error = await createReferral(REFERRAL_FIXTURE).catch(
      (caught: unknown) => caught,
    )

    expect(error).toBeInstanceOf(DuplicateReferralError)
    expect((error as DuplicateReferralError).matchingReferralId).toBe(
      'CC-2026-0001',
    )
  })

  it('explains when the submitted referral ID already exists', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            detail:
              'Referral ID CC-2026-0001 already exists. Enter a unique Referral ID.',
          }),
          { status: 409, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    )

    await expect(createReferral(REFERRAL_FIXTURE)).rejects.toThrow(
      'Referral ID CC-2026-0001 already exists. Enter a unique Referral ID.',
    )
  })

  it('adds an explicit duplicate-bypass query when confirmed', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(SUBMISSION_FIXTURE), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await createReferral(REFERRAL_FIXTURE, true)

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8000/api/referrals?bypass_duplicate_warning=true',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('updates one referral as JSON', async () => {
    const updatedReferral = { ...REFERRAL_FIXTURE, site: 'East Clinic' }
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(updatedReferral), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(
      updateReferral(REFERRAL_FIXTURE.referral_id, updatedReferral),
    ).resolves.toEqual(updatedReferral)
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8000/api/referrals/REF-1001',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify(updatedReferral),
      }),
    )
  })

  it('URL-encodes the referral ID used by the update endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(REFERRAL_FIXTURE), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await updateReferral('REF/100 1', REFERRAL_FIXTURE)

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8000/api/referrals/REF%2F100%201',
      expect.any(Object),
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

  it('surfaces an API detail message from a failed update', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: 'Referral was not found.' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )

    await expect(
      updateReferral('REF-404', REFERRAL_FIXTURE),
    ).rejects.toThrow('Referral was not found.')
  })

  it('uses a status-aware fallback when an error body is not JSON', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('unavailable', { status: 503 })),
    )

    await expect(
      updateReferral('REF-1001', REFERRAL_FIXTURE),
    ).rejects.toThrow('Unable to update the referral (status 503).')
  })
})
