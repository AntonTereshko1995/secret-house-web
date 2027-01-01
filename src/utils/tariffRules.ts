import type { TariffType } from '../types/booking.types'

/**
 * Guests may book these tariffs for Friday/Saturday only on the day of arrival.
 * Mirrors services/booking_rules.py in secret-house-api, which has the final say.
 * The admin can switch the rule off: pass `isWeekend12hRuleActive` from PricingContext.
 */
const ADVANCE_BLOCKED_TARIFFS: TariffType[] = ['12h-standard']
const ADVANCE_BLOCKED_WEEKDAYS = [5, 6] // Date.getDay(): 5 = Friday, 6 = Saturday

export const ADVANCE_BLOCKED_MESSAGE =
  'Тариф «12 часов» на пятницу и субботу можно забронировать только в день заезда.'

const minskDateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Minsk',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Calendar date shown by the picker (browser-local parts) as "YYYY-MM-DD". */
function toDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** Current date at the house (Minsk) as "YYYY-MM-DD", whatever the browser timezone. */
export function minskToday(now: Date = new Date()): string {
  const parts = Object.fromEntries(
    minskDateFormat.formatToParts(now).map(part => [part.type, part.value]),
  )
  return `${parts.year}-${parts.month}-${parts.day}`
}

/** True when the Friday/Saturday rule applies to the tariff, e.g. to show the hint. */
export function hasAdvanceBookingRule(tariff: string | undefined, isRuleActive: boolean): boolean {
  return isRuleActive && ADVANCE_BLOCKED_TARIFFS.includes(tariff as TariffType)
}

/** True when a guest may not book this tariff for this check-in day yet. */
export function isAdvanceBookingBlocked(
  tariff: string | undefined,
  checkIn: Date,
  isRuleActive: boolean,
  today: string = minskToday(),
): boolean {
  return (
    hasAdvanceBookingRule(tariff, isRuleActive) &&
    ADVANCE_BLOCKED_WEEKDAYS.includes(checkIn.getDay()) &&
    toDateKey(checkIn) > today
  )
}

/** These tariffs are available for check-in from Monday to Thursday only. */
const WORK_TARIFFS: TariffType[] = ['work-standard', 'incognito-work']
const WORK_WEEKDAYS = [1, 2, 3, 4] // Date.getDay(): 1 = Monday … 4 = Thursday

export const WORK_WEEKDAYS_MESSAGE =
  'Рабочий тариф доступен только в будние дни: заезд с понедельника по четверг.'

export function isWorkTariff(tariff: string | undefined): boolean {
  return WORK_TARIFFS.includes(tariff as TariffType)
}

/** True when a work tariff cannot start on this day of the week. */
export function isWorkTariffDayBlocked(tariff: string | undefined, checkIn: Date): boolean {
  return isWorkTariff(tariff) && !WORK_WEEKDAYS.includes(checkIn.getDay())
}

/** True when a guest may not check in on this day: the calendar shows it in red. */
export function isCheckInDateBlocked(
  tariff: string | undefined,
  checkIn: Date,
  isWeekend12hRuleActive: boolean,
  today: string = minskToday(),
): boolean {
  return (
    isWorkTariffDayBlocked(tariff, checkIn) ||
    isAdvanceBookingBlocked(tariff, checkIn, isWeekend12hRuleActive, today)
  )
}

/** Explains the red days next to the check-in calendar, or null if the tariff has no date rule. */
export function getCheckInRuleMessage(
  tariff: string | undefined,
  isWeekend12hRuleActive: boolean,
): string | null {
  if (isWorkTariff(tariff)) return WORK_WEEKDAYS_MESSAGE
  if (hasAdvanceBookingRule(tariff, isWeekend12hRuleActive)) return ADVANCE_BLOCKED_MESSAGE
  return null
}
