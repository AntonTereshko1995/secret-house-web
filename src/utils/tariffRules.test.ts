import { describe, expect, it } from 'vitest'
import {
  ADVANCE_BLOCKED_MESSAGE,
  getCheckInRuleMessage,
  isAdvanceBookingBlocked,
  isCheckInDateBlocked,
  minskToday,
  WORK_WEEKDAYS_MESSAGE,
} from './tariffRules'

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

describe('work tariffs', () => {
  const WORK_TARIFFS = ['work-standard', 'incognito-work']

  it('cannot start from Friday to Sunday, even on the same day', () => {
    for (const tariff of WORK_TARIFFS) {
      for (const d of [8, 9, 10]) {
        expect(isCheckInDateBlocked(tariff, day(d), true, THU)).toBe(true)
      }
      expect(isCheckInDateBlocked(tariff, day(8), true, FRI)).toBe(true)
    }
  })

  it('can start from Monday to Thursday', () => {
    for (const tariff of WORK_TARIFFS) {
      for (const d of [11, 12, 13, 14]) {
        expect(isCheckInDateBlocked(tariff, day(d), true, THU)).toBe(false)
      }
    }
  })

  it('does not depend on the 12-hour rule switch', () => {
    expect(isCheckInDateBlocked('work-standard', day(9), false, THU)).toBe(true)
  })
})

describe('check-in calendar', () => {
  it('still applies the 12-hour rule', () => {
    expect(isCheckInDateBlocked('12h-standard', day(9), true, THU)).toBe(true)
    expect(isCheckInDateBlocked('12h-standard', day(9), true, SAT)).toBe(false)
    expect(isCheckInDateBlocked('12h-standard', day(9), false, THU)).toBe(false)
  })

  it('leaves tariffs without a date rule alone', () => {
    for (const tariff of ['daily-couple', 'incognito-12h', undefined]) {
      expect(isCheckInDateBlocked(tariff, day(9), true, THU)).toBe(false)
      expect(getCheckInRuleMessage(tariff, true)).toBeNull()
    }
  })

  it('explains the rule of the chosen tariff', () => {
    expect(getCheckInRuleMessage('work-standard', false)).toBe(WORK_WEEKDAYS_MESSAGE)
    expect(getCheckInRuleMessage('incognito-work', true)).toBe(WORK_WEEKDAYS_MESSAGE)
    expect(getCheckInRuleMessage('12h-standard', true)).toBe(ADVANCE_BLOCKED_MESSAGE)
    expect(getCheckInRuleMessage('12h-standard', false)).toBeNull()
  })
})
