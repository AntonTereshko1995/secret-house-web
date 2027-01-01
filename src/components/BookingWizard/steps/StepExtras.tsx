import { useMemo, useState } from 'react'
import { BATH_TUB_BUFFER_HOURS, calculateTotalPrice, getTariffConfig } from '../../../utils/booking'
import type { BookedPeriod } from '../../../utils/booking'
import {
  buildExtrasFields,
  getAvailableExtras,
  getInitialSelection,
  isComboApplied,
  type ExtraId,
  type ExtrasSelection,
} from '../../../utils/extras'
import { usePricingContext } from '../../../context/PricingContext'
import { logger } from '../../../services/logger'
import type { StepProps, TariffConfig } from '../../../types/booking.types'

const EXTRAS: Record<ExtraId, { title: string; hint: string; price: (c: TariffConfig) => number }> = {
  sauna: { title: 'Сауна', hint: 'Полотенца и банные принадлежности включены', price: (c) => c.saunaPrice },
  bathTub: { title: 'Банный чан', hint: 'С подогревом, на открытом воздухе', price: (c) => c.bathTubPrice },
  secretRoom: { title: 'Секретная комната', hint: 'Приватное пространство для особых сценариев', price: (c) => c.secretRoomPrice },
  extraBedroom: { title: 'Вторая спальня', hint: 'Откроем обе спальные комнаты', price: (c) => c.extraBedroomPrice },
  photoshoot: { title: 'Фотосессия', hint: '2 часа съёмки и 15 обработанных фотографий', price: (c) => c.photoshootPrice },
}

/** The tub needs a longer break after the previous guest than the house itself. */
function hasAdequateBuffer(checkIn: Date, periods: BookedPeriod[]): boolean {
  const bufferMs = BATH_TUB_BUFFER_HOURS * 3_600_000
  return !periods.some((p) => {
    const gapMs = checkIn.getTime() - p.checkOut.getTime()
    return gapMs > 0 && gapMs < bufferMs
  })
}

function atTime(date: Date, time: string): Date {
  const [h, m] = time.split(':').map(Number)
  const result = new Date(date)
  result.setHours(h, m, 0, 0)
  return result
}

function addOneHour(date: Date, time: string): { date: Date; time: string } {
  const shifted = atTime(date, time)
  shifted.setHours(shifted.getHours() + 1)
  return {
    date: new Date(shifted.getFullYear(), shifted.getMonth(), shifted.getDate()),
    time: `${String(shifted.getHours()).padStart(2, '0')}:${String(shifted.getMinutes()).padStart(2, '0')}`,
  }
}

function StepExtras({ formData, updateFormData, nextStep, prevStep, bookedPeriods = [] }: StepProps) {
  const { isSaunaBathTubComboActive } = usePricingContext()
  const [selection, setSelection] = useState<ExtrasSelection>(() => getInitialSelection(formData))
  const [bufferError, setBufferError] = useState(false)

  const config = getTariffConfig(formData.tariff ?? '')
  const available = getAvailableExtras(formData)
  const shiftedCheckIn = useMemo(
    () => formData.checkInDate && formData.checkInTime
      ? addOneHour(formData.checkInDate, formData.checkInTime)
      : null,
    [formData.checkInDate, formData.checkInTime],
  )

  if (!config) return null

  const fields = buildExtrasFields(available, selection, config, isSaunaBathTubComboActive)
  const isCombo = available.includes('bathTub') && isComboApplied(selection, config, isSaunaBathTubComboActive)
  const comboSaving = config.saunaPrice + config.bathTubPrice - (config.combinedSaunaBathTubPrice ?? 0)
  const { totalPrice } = calculateTotalPrice({ ...formData, ...fields })

  const toggle = (id: ExtraId) => {
    setSelection((prev) => ({ ...prev, [id]: !prev[id] }))
    if (id === 'bathTub') setBufferError(false)
  }

  const handleNext = () => {
    if (
      available.includes('bathTub') && selection.bathTub &&
      formData.checkInDate && formData.checkInTime &&
      !hasAdequateBuffer(atTime(formData.checkInDate, formData.checkInTime), bookedPeriods)
    ) {
      setBufferError(true)
      return
    }
    logger.info('booking_select', { step: 'extras', tariff: formData.tariff, isCombo, ...fields })
    updateFormData(fields)
    nextStep()
  }

  const handleShiftCheckIn = () => {
    if (!shiftedCheckIn) return
    // Move the checkout too, so the stay keeps its length
    const checkOut = formData.checkOutDate && formData.checkOutTime
      ? addOneHour(formData.checkOutDate, formData.checkOutTime)
      : null
    logger.info('booking_select', { step: 'bath_tub_shift_checkin', newCheckInTime: shiftedCheckIn.time, tariff: formData.tariff })
    updateFormData({
      checkInDate: shiftedCheckIn.date,
      checkInTime: shiftedCheckIn.time,
      ...(checkOut && { checkOutDate: checkOut.date, checkOutTime: checkOut.time }),
    })
    setBufferError(!hasAdequateBuffer(atTime(shiftedCheckIn.date, shiftedCheckIn.time), bookedPeriods))
  }

  return (
    <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-800 shadow-2xl">
      <h2 className="text-lg sm:text-xl font-bold text-white mb-1">Что добавить?</h2>
      <p className="text-gray-400 mb-4 text-sm">Отметьте нужное или сразу нажмите «Далее».</p>

      <div className="space-y-2 mb-4">
        {available.map((id) => {
          const { title, hint, price } = EXTRAS[id]
          const isSelected = selection[id]
          const amount = price(config)
          return (
            <label
              key={id}
              className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                isSelected ? 'border-amber-400 bg-amber-400/10' : 'border-zinc-700 hover:border-zinc-500'
              }`}
            >
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => toggle(id)}
                className="w-5 h-5 shrink-0 accent-amber-400"
              />
              <span className="flex-1 min-w-0">
                <span className="block text-white font-semibold text-base">{title}</span>
                <span className="block text-gray-400 text-sm">{hint}</span>
              </span>
              <span className="text-amber-400 font-bold whitespace-nowrap">
                {amount > 0 ? `+${amount} BYN` : 'Включено'}
              </span>
            </label>
          )
        })}
      </div>

      {isCombo && comboSaving > 0 && (
        <p className="text-green-400 text-sm mb-4">
          Сауна и чан вместе за {config.combinedSaunaBathTubPrice} BYN, вы экономите {comboSaving} BYN
        </p>
      )}

      {bufferError && (
        <div role="alert" className="bg-red-950/40 border border-red-500/40 p-3 rounded-lg mb-4 space-y-3">
          <p className="text-red-400 text-sm">
            Для бронирования с банным чаном нужен перерыв не менее {BATH_TUB_BUFFER_HOURS} часов после предыдущего гостя.
          </p>
          {shiftedCheckIn && (
            <button
              type="button"
              onClick={handleShiftCheckIn}
              className="w-full border border-amber-400/60 bg-amber-400/10 hover:bg-amber-400/20 text-amber-300 font-bold py-2.5 px-4 rounded-lg text-sm transition-colors"
            >
              Перенести заезд на {shiftedCheckIn.time}
            </button>
          )}
        </div>
      )}

      <div className="flex items-baseline justify-between border-t border-zinc-800 pt-3 mb-4" aria-live="polite">
        <span className="text-gray-400 text-sm">Итого сейчас</span>
        <span className="text-white font-bold text-2xl">{totalPrice} BYN</span>
      </div>

      <div className="flex gap-4">
        <button
          type="button"
          onClick={prevStep}
          className="flex-1 border border-zinc-600 bg-transparent hover:bg-zinc-800/50 text-zinc-300 font-bold py-2 px-4 rounded-xl uppercase tracking-wider transition-all"
        >
          Назад
        </button>
        <button
          type="button"
          onClick={handleNext}
          className="flex-1 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-black font-bold py-2 px-4 rounded-xl uppercase tracking-wider transition-all"
        >
          Далее
        </button>
      </div>
    </div>
  )
}

export default StepExtras
