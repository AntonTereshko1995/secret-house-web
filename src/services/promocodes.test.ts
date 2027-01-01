import { afterEach, describe, expect, it, vi } from 'vitest'
import { errorMessage } from './adminApi'
import { searchMyBookings } from './api'

vi.mock('./logger', () => ({
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

function stubResponse(body: unknown) {
  vi.stubGlobal('window', { location: { origin: 'http://localhost' } })
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => body }))
}

afterEach(() => vi.unstubAllGlobals())

describe('searchMyBookings', () => {
  it('returns bookings and personal promo codes', async () => {
    const body = { bookings: [{ bookingId: 1 }], personalPromocodes: [{ name: 'ivan10' }] }
    stubResponse(body)

    expect(await searchMyBookings('@ivan')).toEqual(body)
  })

  it('accepts the plain list of an API without personal promo codes', async () => {
    stubResponse([{ bookingId: 1 }])

    expect(await searchMyBookings('@ivan')).toEqual({
      bookings: [{ bookingId: 1 }],
      personalPromocodes: [],
    })
  })
})

describe('errorMessage', () => {
  it('reads a plain detail and a validation list', () => {
    expect(errorMessage({ detail: 'Промокод не найден' })).toBe('Промокод не найден')
    expect(errorMessage({ detail: [{ msg: 'Value error, Укажите контакт' }] })).toBe('Укажите контакт')
    expect(errorMessage(null)).toBeUndefined()
  })
})
