import { describe, expect, it } from 'vitest'
import { resolveWizardStart } from './bookingDraft'

const now = new Date(2027, 0, 1)
const defaults = { guestCount: 2 }

describe('resolveWizardStart', () => {
  it('starts from the tariff without a link or a draft', () => {
    expect(resolveWizardStart(defaults, '', null, null, now)).toEqual({ formData: defaults, stepId: 'tariff' })
  })

  it('continues a draft', () => {
    const draft = { tariff: 'daily-couple' as const, guestCount: 3 }
    expect(resolveWizardStart(defaults, '', draft, 'extras', now)).toEqual({ formData: draft, stepId: 'extras' })
  })

  it('skips the tariff step when the link names a tariff', () => {
    const start = resolveWizardStart(defaults, '?tariff=12h-standard', null, null, now)
    expect(start.stepId).toBe('checkin')
    expect(start.formData.tariff).toBe('12h-standard')
  })

  it('carries the date from the calendar and asks for the tariff', () => {
    const start = resolveWizardStart(defaults, '?date=2027-01-09', { checkInTime: '12:00', basePrice: 500 }, 'summary', now)
    expect(start.stepId).toBe('tariff')
    expect(start.formData).toMatchObject({ checkInDate: new Date(2027, 0, 9), checkInTime: undefined, basePrice: 0 })
  })

  it('drops options the new tariff does not have', () => {
    const draft = { tariff: '12h-standard' as const, hasSecretRoom: true, secretRoomPrice: 70, bedroomType: 'white' as const }
    const { formData } = resolveWizardStart(defaults, '?tariff=daily-couple', draft, 'extras', now)
    expect(formData).not.toHaveProperty('hasSecretRoom')
    expect(formData).not.toHaveProperty('bedroomType')
  })

  it('never reuses a created booking or a certificate for a new choice', () => {
    for (const draft of [{ createdPublicId: 'abc', comment: 'x' }, { giftId: 1, comment: 'x' }]) {
      const { formData } = resolveWizardStart(defaults, '?tariff=daily-couple', draft, 'receipt', now)
      expect(formData).toEqual({ ...defaults, tariff: 'daily-couple', wineSelection: [], winePrice: 0, needsTransfer: false, transferPrice: 0 })
    }
  })
})
