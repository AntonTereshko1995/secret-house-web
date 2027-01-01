import { describe, expect, it } from 'vitest'
import { TARIFF_CONFIG } from './booking'
import { buildExtrasFields, getAvailableExtras, getInitialSelection } from './extras'
import type { TariffConfig } from '../types/booking.types'

const config: TariffConfig = {
  ...TARIFF_CONFIG['12h-standard'],
  saunaPrice: 120,
  bathTubPrice: 180,
  combinedSaunaBathTubPrice: 250,
  secretRoomPrice: 70,
  extraBedroomPrice: 60,
  photoshootPrice: 100,
}
const none = getInitialSelection({})

describe('getAvailableExtras', () => {
  it('depends on the tariff', () => {
    expect(getAvailableExtras({})).toEqual([])
    expect(getAvailableExtras({ tariff: 'incognito-12h' })).toEqual(['bathTub'])
    expect(getAvailableExtras({ tariff: 'incognito-daily' })).toEqual(['bathTub', 'photoshoot'])
    expect(getAvailableExtras({ tariff: 'daily-couple' })).toEqual(['sauna', 'bathTub', 'photoshoot'])
    expect(getAvailableExtras({ tariff: '12h-standard' })).toEqual(['sauna', 'bathTub', 'secretRoom', 'extraBedroom'])
  })

  it('hides what a gift certificate already covers', () => {
    expect(getAvailableExtras({
      tariff: '12h-standard', giftId: 1, giftHasSauna: true, giftHasSecretRoom: true,
    })).toEqual(['bathTub', 'extraBedroom'])
  })
})

describe('buildExtrasFields', () => {
  const all = getAvailableExtras({ tariff: '12h-standard' })

  it('charges separate prices without the combo', () => {
    expect(buildExtrasFields(all, { ...none, sauna: true, bathTub: true }, config, false))
      .toMatchObject({ saunaPrice: 120, bathTubPrice: 180 })
  })

  it('puts the combined price into saunaPrice with the combo', () => {
    expect(buildExtrasFields(all, { ...none, sauna: true, bathTub: true }, config, true))
      .toMatchObject({ hasSauna: true, hasBathTub: true, saunaPrice: 250, bathTubPrice: 0 })
  })

  it('needs both options for the combo', () => {
    expect(buildExtrasFields(all, { ...none, bathTub: true }, config, true))
      .toMatchObject({ hasSauna: false, saunaPrice: 0, bathTubPrice: 180 })
    expect(buildExtrasFields(all, { ...none, sauna: true }, config, true))
      .toMatchObject({ saunaPrice: 120, hasBathTub: false, bathTubPrice: 0 })
  })

  it('zeroes prices of unselected extras', () => {
    expect(buildExtrasFields(all, none, config, true)).toEqual({
      hasSauna: false, saunaPrice: 0, hasBathTub: false, bathTubPrice: 0,
      hasExtraBedroom: false, extraBedroomPrice: 0, hasSecretRoom: false, secretRoomPrice: 0,
    })
  })

  it('does not touch flags covered by a gift certificate', () => {
    const form = { tariff: '12h-standard' as const, giftId: 1, giftHasSauna: true, hasSauna: true }
    const fields = buildExtrasFields(getAvailableExtras(form), getInitialSelection(form), config, false)
    expect(fields).not.toHaveProperty('hasSauna')
    expect(fields.saunaPrice).toBe(120)
  })
})
