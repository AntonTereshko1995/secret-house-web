import type { TariffType } from '../types/booking.types'

/** Tariffs that a link may preselect (a gift certificate needs its code first). */
const LINKABLE_TARIFFS: TariffType[] = [
  'incognito-daily', 'incognito-12h', 'incognito-work',
  'daily-3plus', 'daily-couple', '12h-standard', 'work-standard',
]

export interface BookingEntry {
  tariff?: TariffType
  checkInDate?: Date
}

/** Link to the wizard with the guest's choice carried over. */
export function bookingLink({ tariff, checkInDate }: BookingEntry = {}): string {
  const params = new URLSearchParams()
  if (tariff) params.set('tariff', tariff)
  if (checkInDate) {
    const month = String(checkInDate.getMonth() + 1).padStart(2, '0')
    const day = String(checkInDate.getDate()).padStart(2, '0')
    params.set('date', `${checkInDate.getFullYear()}-${month}-${day}`)
  }
  const query = params.toString()
  return query ? `/booking?${query}` : '/booking'
}

/** Reads ?tariff=&date= and drops anything unknown, malformed or in the past. */
export function parseBookingEntry(search: string, now: Date = new Date()): BookingEntry {
  const params = new URLSearchParams(search)
  const entry: BookingEntry = {}

  const tariff = params.get('tariff') as TariffType | null
  if (tariff && LINKABLE_TARIFFS.includes(tariff)) entry.tariff = tariff

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(params.get('date') ?? '')
  if (match) {
    const [year, month, day] = match.slice(1).map(Number)
    const date = new Date(year, month - 1, day)
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const isRealDate = date.getMonth() === month - 1 && date.getDate() === day
    if (isRealDate && date >= today) entry.checkInDate = date
  }
  return entry
}
