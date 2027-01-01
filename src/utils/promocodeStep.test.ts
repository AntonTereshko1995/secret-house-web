import { describe, expect, it } from 'vitest'
import { promoFormFields, restorePromoValidation } from './promocodeStep'

const checked = {
  valid: true,
  discount: 50,
  discountPercentage: 10,
  message: 'Промокод применён!',
  promocodeId: 7,
}

describe('promo code step', () => {
  it('keeps the promo code id when the guest returns to the step and continues', () => {
    const saved = promoFormFields('REV12345678', checked)
    const savedAgain = promoFormFields('REV12345678', restorePromoValidation(saved))

    expect(savedAgain).toEqual(saved)
    expect(savedAgain.promocodeId).toBe(7)
  })

  it('drops the discount of a valid code that has no id', () => {
    const restored = restorePromoValidation({
      promocode: 'REV12345678',
      promocodeValid: true,
      promocodeDiscount: 50,
    })

    expect(restored).toBeNull()
    expect(promoFormFields('REV12345678', restored)).toMatchObject({
      promocodeDiscount: 0,
      promocodeValid: false,
    })
  })

  it('saves no id or discount for a rejected code', () => {
    const fields = promoFormFields(' BAD ', { ...checked, valid: false })

    expect(fields).toEqual({
      promocode: 'BAD',
      promocodeDiscount: 0,
      promocodeValid: false,
      promocodeId: undefined,
    })
  })

  it('restores nothing when no code was entered', () => {
    expect(restorePromoValidation({})).toBeNull()
  })
})
