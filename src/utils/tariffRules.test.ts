import { describe, expect, it } from 'vitest'
import { isAdvanceBookingBlocked, minskToday } from './tariffRules'

const THU = '2027-01-07'
const FRI = '2027-01-08'
const SAT = '2027-01-09'
const day = (d: number) => new Date(2027, 0, d)

describe('12-hour tariff on Friday and Saturday', () => {
  it('is blocked in advance', () => {
    expect(isAdvanceBookingBlocked('12h-standard', day(8), true, THU)).toBe(true)
    expect(isAdvanceBookingBlocked('12h-standard', day(9), true, THU)).toBe(true)
    expect(isAdvanceBookingBlocked('12h-standard', day(9), true, FRI)).toBe(true)
  })

  it('is allowed on the day of arrival', () => {
    expect(isAdvanceBookingBlocked('12h-standard', day(8), true, FRI)).toBe(false)
    expect(isAdvanceBookingBlocked('12h-standard', day(9), true, SAT)).toBe(false)
  })

  it('is allowed in advance from Sunday to Thursday', () => {
    for (const d of [10, 11, 12, 13, 14]) {
      expect(isAdvanceBookingBlocked('12h-standard', day(d), true, THU)).toBe(false)
    }
  })

  it('does not affect other tariffs', () => {
    for (const tariff of ['incognito-12h', 'daily-couple', 'work-standard', undefined]) {
      expect(isAdvanceBookingBlocked(tariff, day(9), true, THU)).toBe(false)
    }
  })

  it('blocks nothing when the admin switched the rule off', () => {
    expect(isAdvanceBookingBlocked('12h-standard', day(9), false, THU)).toBe(false)
  })

  it('takes today from Minsk, not from the browser', () => {
    expect(minskToday(new Date('2027-01-08T20:59:00Z'))).toBe(FRI)
    expect(minskToday(new Date('2027-01-08T21:00:00Z'))).toBe(SAT)
  })
})
