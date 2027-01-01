import { describe, expect, it, vi } from 'vitest'
import type { AdminGiftDTO } from '../services/adminApi'
import {
  giftBuyerMessage,
  giftIncludedServices,
  giftListPrice,
  giftServiceLabels,
  giftServicesForTariff,
} from './gift'

vi.mock('../services/logger', () => ({
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

const NONE = { hasSauna: false, hasSecretRoom: false, hasAdditionalBedroom: false, hasBathTub: false }
const ALL = { hasSauna: true, hasSecretRoom: true, hasAdditionalBedroom: true, hasBathTub: true }

describe('giftIncludedServices', () => {
  it('follows the tariff', () => {
    expect(giftIncludedServices('12h-standard')).toEqual([])
    expect(giftIncludedServices('daily-couple')).toEqual(['hasSecretRoom', 'hasAdditionalBedroom'])
    expect(giftIncludedServices('incognito-12h')).toEqual(['hasSauna', 'hasSecretRoom', 'hasAdditionalBedroom'])
  })
})

describe('giftServicesForTariff', () => {
  it('switches included services on and off with the tariff', () => {
    const incognito = giftServicesForTariff({ ...NONE, hasBathTub: true }, '12h-standard', 'incognito-12h')
    expect(incognito).toEqual(ALL)
    expect(giftServicesForTariff(incognito, 'incognito-12h', '12h-standard')).toEqual({ ...NONE, hasBathTub: true })
  })

  it('repairs a stored certificate when the tariff stays the same', () => {
    expect(giftServicesForTariff(NONE, 'daily-couple', 'daily-couple'))
      .toEqual({ ...NONE, hasSecretRoom: true, hasAdditionalBedroom: true })
  })
})

describe('giftListPrice', () => {
  // Default price list from TARIFF_CONFIG
  it('adds the chosen services to the tariff price', () => {
    expect(giftListPrice('12h-standard', NONE)).toBe(250)
    expect(giftListPrice('12h-standard', ALL)).toBe(250 + 120 + 180 + 70 + 70)
  })

  it('does not charge for services included in the tariff', () => {
    expect(giftListPrice('incognito-daily', ALL)).toBe(900 + 130)
  })
})

describe('giftBuyerMessage', () => {
  const gift: AdminGiftDTO = {
    id: 1, code: 'ABCDEFGHIJKLMNO', status: 'active', buyerContact: '@ivan', tariff: '12h-standard',
    ...NONE, price: 250, dateExpired: '2027-07-01', bookings: [],
  }

  it('has the code and the last valid day', () => {
    const text = giftBuyerMessage(gift)
    expect(text).toContain('Код: ABCDEFGHIJKLMNO')
    expect(text).toContain('до 01.07.2027 включительно')
    expect(text).not.toContain('Включено')
  })

  it('lists services, including the ones from the tariff', () => {
    // The public wizard stores false for rooms that a daily tariff already includes
    expect(giftServiceLabels({ ...gift, tariff: 'daily-couple', hasBathTub: true }))
      .toEqual(['Банный чан', 'Секретная комната', 'Вторая спальня'])
  })
})
