import { useId, type FormEvent } from 'react'
import type { AdminGiftDTO, AdminGiftPayload, AdminGiftServices } from '../services/adminApi'
import type { GiftTariffType } from '../types/gift.types'
import { getTariffOptions } from '../utils/booking'
import {
  GIFT_SERVICES,
  giftIncludedServices,
  giftListPrice,
  giftServicesForTariff,
} from '../utils/gift'

/** `price` and `dateExpired` hold the raw input values: both can be empty while typing. */
export interface GiftForm extends Omit<AdminGiftPayload, 'price'> {
  price: string
  isPaid: boolean
}

interface GiftFormPanelProps {
  form: GiftForm
  /** The certificate being edited, or null when creating a new one. */
  editing: AdminGiftDTO | null
  loading: boolean
  error: string | null
  onChange: (form: GiftForm) => void
  onSave: (e: FormEvent) => void
  onCancel: () => void
}

const LABEL = 'block text-zinc-500 text-xs uppercase tracking-wider mb-1.5'
const INPUT = `w-full bg-black/60 border border-zinc-700 rounded-lg px-3 py-2.5 text-white text-sm
  focus:outline-none focus:border-amber-500/60 placeholder-zinc-600`
const HINT = 'text-zinc-500 text-xs mt-1'

export default function GiftFormPanel({
  form, editing, loading, error, onChange, onSave, onCancel,
}: GiftFormPanelProps) {
  const id = useId()
  const included = giftIncludedServices(form.tariff)
  const listPrice = giftListPrice(form.tariff, form)
  const tariffs = getTariffOptions().filter(t => t.id !== 'gift-certificate')

  // A new certificate follows the price list. An issued one is already paid for: keep its price.
  const changePriced = (next: GiftForm) =>
    onChange(editing ? next : { ...next, price: String(giftListPrice(next.tariff, next)) })

  const changeTariff = (tariff: GiftTariffType) => {
    const { hasSauna, hasSecretRoom, hasAdditionalBedroom, hasBathTub } = form
    const services = { hasSauna, hasSecretRoom, hasAdditionalBedroom, hasBathTub }
    changePriced({ ...form, tariff, ...giftServicesForTariff(services, form.tariff, tariff) })
  }

  const changeService = (key: keyof AdminGiftServices, checked: boolean) =>
    changePriced({ ...form, [key]: checked })

  return (
    <div className="bg-zinc-900 border border-amber-500/30 rounded-xl p-5 mb-5">
      <h2 className="text-sm font-bold text-amber-400 uppercase tracking-widest mb-4">
        {editing ? `Изменить сертификат №${editing.id}` : 'Новый сертификат'}
      </h2>

      <form onSubmit={onSave} className="space-y-4">
        <div>
          <label htmlFor={`${id}-contact`} className={LABEL}>Контакт покупателя</label>
          <input
            id={`${id}-contact`}
            type="text"
            value={form.buyerContact}
            onChange={e => onChange({ ...form, buyerContact: e.target.value })}
            required
            maxLength={100}
            autoComplete="off"
            placeholder="@username или +375XXXXXXXXX"
            className={INPUT}
          />
        </div>

        <div>
          <label htmlFor={`${id}-tariff`} className={LABEL}>Тариф</label>
          <select
            id={`${id}-tariff`}
            value={form.tariff}
            onChange={e => changeTariff(e.target.value as GiftTariffType)}
            className={INPUT}
          >
            {tariffs.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>

        <fieldset>
          <legend className={LABEL}>Услуги</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {GIFT_SERVICES.map(({ key, label }) => {
              const isIncluded = included.includes(key)
              return (
                <label
                  key={key}
                  className={`flex items-center gap-2 ${isIncluded ? '' : 'cursor-pointer'}`}
                >
                  <input
                    type="checkbox"
                    checked={form[key] || isIncluded}
                    disabled={isIncluded}
                    onChange={e => changeService(key, e.target.checked)}
                    className="accent-amber-500 w-4 h-4 shrink-0"
                  />
                  <span className="text-zinc-300 text-sm">
                    {label}
                    {isIncluded && <span className="text-zinc-500 text-xs"> · входит в тариф</span>}
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${id}-price`} className={LABEL}>Номинал, BYN</label>
            <input
              id={`${id}-price`}
              type="number"
              value={form.price}
              onChange={e => onChange({ ...form, price: e.target.value })}
              required
              min={1}
              step="any"
              aria-describedby={`${id}-price-hint`}
              className={INPUT}
            />
            <button
              type="button"
              onClick={() => onChange({ ...form, price: String(listPrice) })}
              className="text-amber-400 hover:text-amber-300 text-xs underline underline-offset-2 mt-1.5"
            >
              По прайсу: {listPrice} BYN
            </button>
            <p id={`${id}-price-hint`} className={HINT}>
              Эта сумма вычитается из стоимости брони. Для подарка или розыгрыша укажите полную
              стоимость, не 0.
            </p>
          </div>

          <div>
            <label htmlFor={`${id}-expires`} className={LABEL}>Действует до</label>
            <input
              id={`${id}-expires`}
              type="date"
              value={form.dateExpired}
              onChange={e => onChange({ ...form, dateExpired: e.target.value })}
              required={editing !== null}
              aria-describedby={editing ? undefined : `${id}-expires-hint`}
              className={`${INPUT} [color-scheme:dark]`}
            />
            {!editing && (
              <p id={`${id}-expires-hint`} className={HINT}>Пусто — 6 месяцев с сегодняшнего дня</p>
            )}
          </div>
        </div>

        {!editing && (
          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPaid}
                onChange={e => onChange({ ...form, isPaid: e.target.checked })}
                aria-describedby={`${id}-paid-hint`}
                className="accent-amber-500 w-4 h-4"
              />
              <span className="text-zinc-300 text-sm">Оплата получена</span>
            </label>
            <p id={`${id}-paid-hint`} className={HINT}>
              Выключите, если деньги ещё не пришли: код не будет работать
            </p>
          </div>
        )}

        {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="submit"
            disabled={loading || !form.buyerContact.trim()}
            className="flex-1 bg-amber-500 hover:bg-amber-400 disabled:bg-zinc-700 disabled:text-zinc-500
              text-black font-bold py-2.5 rounded-lg text-sm transition-all"
          >
            {loading ? 'Сохранение…' : editing ? 'Сохранить' : 'Создать'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2.5 rounded-lg border border-zinc-700 text-zinc-400 hover:border-zinc-500
              hover:text-white disabled:opacity-50 text-sm transition-all"
          >
            Отмена
          </button>
        </div>
      </form>
    </div>
  )
}
