import type { BookingFormData } from '../types/booking.types'

/** Result of a promo code check, as kept by the promo code step. */
export interface PromoValidation {
  valid: boolean
  discount: number
  discountPercentage: number
  message: string
  promocodeId?: number
  isPersonal?: boolean
}

type PromoFields = Pick<
  BookingFormData,
  'promocode' | 'promocodeDiscount' | 'promocodeValid' | 'promocodeId'
>

/**
 * Rebuilds the check result when the guest returns to the promo code step.
 * A valid code without its id cannot be redeemed by the API, so it must be
 * checked again instead of keeping a discount that no code pays for.
 */
export function restorePromoValidation(formData: Partial<PromoFields>): PromoValidation | null {
  if (!formData.promocode || formData.promocodeValid === undefined) return null
  if (formData.promocodeValid && formData.promocodeId === undefined) return null
  return {
    valid: formData.promocodeValid,
    discount: formData.promocodeDiscount || 0,
    discountPercentage: 0,
    message: formData.promocodeValid
      ? `Скидка ${formData.promocodeDiscount} BYN`
      : 'Промокод недействителен',
    promocodeId: formData.promocodeId,
  }
}

/** Form fields to save when the guest leaves the promo code step. */
export function promoFormFields(promocode: string, result: PromoValidation | null): PromoFields {
  const applied = result?.valid ? result : null
  return {
    promocode: promocode.trim() || undefined,
    promocodeDiscount: applied?.discount ?? 0,
    promocodeValid: applied !== null,
    promocodeId: applied?.promocodeId,
  }
}
