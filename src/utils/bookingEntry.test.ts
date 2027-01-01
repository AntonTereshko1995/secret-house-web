import { describe, expect, it } from 'vitest'
import { bookingLink, parseBookingEntry } from './bookingEntry'

const now = new Date(2027, 0, 1, 15, 0)

describe('booking entry links', () => {
  it('round-trips tariff and date', () => {
    const link = bookingLink({ tariff: 'daily-couple', checkInDate: new Date(2027, 0, 9) })
    expect(link).toBe('/booking?tariff=daily-couple&date=2027-01-09')
    expect(parseBookingEntry(link.split('?')[1], now)).toEqual({
      tariff: 'daily-couple', checkInDate: new Date(2027, 0, 9),
    })
  })

  it('has no query without a choice', () => {
    expect(bookingLink()).toBe('/booking')
    expect(parseBookingEntry('', now)).toEqual({})
  })

  it('accepts today', () => {
    expect(parseBookingEntry('date=2027-01-01', now).checkInDate).toEqual(new Date(2027, 0, 1))
  })

  it('drops unknown tariffs, gift certificates, past and impossible dates', () => {
    for (const query of ['tariff=free', 'tariff=gift-certificate', 'date=2026-12-31', 'date=2027-02-31', 'date=soon']) {
      expect(parseBookingEntry(query, now)).toEqual({})
    }
  })
})
