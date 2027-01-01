import { cleanIncompatibleData } from '../components/BookingWizard/navigationLogic'
import type { BookingFormData } from '../types/booking.types'
import { loadFormFromLocalStorage } from './booking'
import { parseBookingEntry } from './bookingEntry'

const STEP_KEY = 'booking-step-draft'

export function saveDraftStep(stepId: string): void {
  try {
    sessionStorage.setItem(STEP_KEY, stepId)
  } catch {
    // Storage is blocked: the wizard works without a draft
  }
}

export function clearDraftStep(): void {
  try {
    sessionStorage.removeItem(STEP_KEY)
  } catch {
    // Storage is blocked: nothing was saved
  }
}

interface WizardStart {
  formData: Partial<BookingFormData>
  stepId: string
}

/**
 * Where the wizard opens. A link with a tariff or a date starts a new choice on top of
 * the saved answers; without one the guest continues from the saved step.
 */
export function resolveWizardStart(
  defaults: Partial<BookingFormData>,
  search: string,
  draft: Partial<BookingFormData> | null = loadFormFromLocalStorage(),
  draftStep: string | null = readDraftStep(),
  now: Date = new Date(),
): WizardStart {
  const entry = parseBookingEntry(search, now)
  const hasEntry = !!(entry.tariff || entry.checkInDate)

  if (!hasEntry) {
    return draft && draftStep
      ? { formData: { ...defaults, ...draft }, stepId: draftStep }
      : { formData: defaults, stepId: 'tariff' }
  }

  // A booking that already exists, or one paid by a certificate, must not leak into a new choice
  const reusable = draft && !draft.createdPublicId && !draft.giftId ? draft : null
  let formData: Partial<BookingFormData> = { ...defaults, ...reusable }
  if (entry.checkInDate) {
    formData = {
      ...formData,
      checkInDate: entry.checkInDate,
      checkInTime: undefined,
      checkOutDate: undefined,
      checkOutTime: undefined,
      durationHours: 0,
      basePrice: 0,
    }
  }
  if (entry.tariff && entry.tariff !== formData.tariff) {
    formData = cleanIncompatibleData(formData, entry.tariff)
  }
  return { formData, stepId: entry.tariff ? 'checkin' : 'tariff' }
}

function readDraftStep(): string | null {
  try {
    return sessionStorage.getItem(STEP_KEY)
  } catch {
    return null
  }
}
