import type { BookingFormData, TariffConfig, TariffType } from '../types/booking.types'

export type ExtraId = 'sauna' | 'bathTub' | 'secretRoom' | 'extraBedroom' | 'photoshoot'
export type ExtrasSelection = Record<ExtraId, boolean>

const SAUNA_TARIFFS: TariffType[] = ['daily-couple', 'daily-3plus', '12h-standard', 'work-standard']
const ROOM_TARIFFS: TariffType[] = ['12h-standard', 'work-standard']
const PHOTOSHOOT_TARIFFS: TariffType[] = ['incognito-daily', 'daily-couple', 'daily-3plus']

/** Extras the guest may choose: supported by the tariff and not already covered by a gift certificate. */
export function getAvailableExtras(formData: Partial<BookingFormData>): ExtraId[] {
  const { tariff } = formData
  if (!tariff || tariff === 'gift-certificate') return []
  const hasGift = !!formData.giftId
  const extras: ExtraId[] = []
  if (SAUNA_TARIFFS.includes(tariff) && !(hasGift && formData.giftHasSauna)) extras.push('sauna')
  if (!(hasGift && formData.giftHasBathTub)) extras.push('bathTub')
  if (ROOM_TARIFFS.includes(tariff)) {
    if (!(hasGift && formData.giftHasSecretRoom)) extras.push('secretRoom')
    if (!(hasGift && formData.giftHasAdditionalBedroom)) extras.push('extraBedroom')
  }
  if (PHOTOSHOOT_TARIFFS.includes(tariff)) extras.push('photoshoot')
  return extras
}

export function getInitialSelection(formData: Partial<BookingFormData>): ExtrasSelection {
  return {
    sauna: !!formData.hasSauna,
    bathTub: !!formData.hasBathTub,
    secretRoom: !!formData.hasSecretRoom,
    extraBedroom: !!formData.hasExtraBedroom,
    photoshoot: !!formData.hasPhotoshoot,
  }
}

/** Sauna + bath tub are sold at one combined price when the admin has switched the combo on. */
export function isComboApplied(
  selection: ExtrasSelection,
  config: TariffConfig,
  isComboActive: boolean,
): boolean {
  return isComboActive && selection.sauna && selection.bathTub && (config.combinedSaunaBathTubPrice ?? 0) > 0
}

/**
 * Form fields (flags and prices) for the chosen extras.
 * Extras that are not available are left out, so gift certificate options stay untouched.
 * With the combo, the combined price is stored in saunaPrice and bathTubPrice is 0.
 */
export function buildExtrasFields(
  available: ExtraId[],
  selection: ExtrasSelection,
  config: TariffConfig,
  isComboActive: boolean,
): Partial<BookingFormData> {
  const fields: Partial<BookingFormData> = {}

  if (available.includes('photoshoot')) {
    fields.hasPhotoshoot = selection.photoshoot
    fields.photoshootPrice = selection.photoshoot ? config.photoshootPrice : 0
  }
  if (available.includes('sauna')) {
    fields.hasSauna = selection.sauna
    fields.saunaPrice = selection.sauna ? config.saunaPrice : 0
  }
  if (available.includes('bathTub')) {
    const combo = isComboApplied(selection, config, isComboActive)
    fields.hasBathTub = selection.bathTub
    fields.bathTubPrice = selection.bathTub && !combo ? config.bathTubPrice : 0
    fields.saunaPrice = combo
      ? config.combinedSaunaBathTubPrice
      : selection.sauna ? config.saunaPrice : 0
  }
  if (available.includes('extraBedroom')) {
    fields.hasExtraBedroom = selection.extraBedroom
    fields.extraBedroomPrice = selection.extraBedroom ? config.extraBedroomPrice : 0
  }
  if (available.includes('secretRoom')) {
    fields.hasSecretRoom = selection.secretRoom
    fields.secretRoomPrice = selection.secretRoom ? config.secretRoomPrice : 0
  }
  return fields
}
