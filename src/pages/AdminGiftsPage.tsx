import { useState, useEffect, useCallback, useRef, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  getAdminToken,
  clearAdminToken,
  adminGetGifts,
  adminCreateGift,
  adminUpdateGift,
  adminConfirmGift,
  adminSetGiftUsed,
  adminDeleteGift,
  type AdminGiftDTO,
  type AdminGiftStatus,
} from '../services/adminApi'
import { logger } from '../services/logger'
import { GiftCard, IssuedNotice, type GiftAction } from '../components/GiftCard'
import GiftFormPanel, { type GiftForm } from '../components/GiftFormPanel'
import { usePricingContext } from '../context/PricingContext'
import type { GiftTariffType } from '../types/gift.types'
import { GIFT_BUTTON, giftListPrice, giftServicesForTariff } from '../utils/gift'

const PAGE_SIZE = 50

const FILTER_TABS: { id: AdminGiftStatus | 'all'; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'unpaid', label: 'Ждут оплаты' },
  { id: 'active', label: 'Действуют' },
  { id: 'used', label: 'Использованы' },
  { id: 'expired', label: 'Истекли' },
]

function blankForm(): GiftForm {
  const tariff: GiftTariffType = 'daily-couple'
  const none = { hasSauna: false, hasSecretRoom: false, hasAdditionalBedroom: false, hasBathTub: false }
  const services = giftServicesForTariff(none, tariff, tariff)
  return {
    buyerContact: '',
    tariff,
    ...services,
    price: String(giftListPrice(tariff, services)),
    dateExpired: '',
    isPaid: true,
  }
}

export default function AdminGiftsPage() {
  const navigate = useNavigate()
  const { loading: pricingLoading } = usePricingContext()

  const [gifts, setGifts] = useState<AdminGiftDTO[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<AdminGiftStatus | 'all'>('all')
  const [searchInput, setSearchInput] = useState('') // what is typed
  const [search, setSearch] = useState('') // what the list is loaded for
  const [loading, setLoading] = useState(false)
  const [listError, setListError] = useState<string | null>(null)

  const [pending, setPending] = useState<{ id: number; action: GiftAction } | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [actionError, setActionError] = useState<{ id: number; message: string } | null>(null)
  const [issued, setIssued] = useState<AdminGiftDTO | null>(null)

  const [form, setForm] = useState<GiftForm | null>(null)
  const [editing, setEditing] = useState<AdminGiftDTO | null>(null)
  const [saveLoading, setSaveLoading] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const handleUnauthorized = useCallback(() => {
    clearAdminToken()
    navigate('/admin')
  }, [navigate])

  useEffect(() => {
    if (!getAdminToken()) navigate('/admin')
  }, [navigate])

  // Only the latest request may update the list: answers can arrive out of order.
  const latestRequest = useRef(0)

  const loadGifts = useCallback(async () => {
    const request = ++latestRequest.current
    setLoading(true)
    setListError(null)
    try {
      const result = await adminGetGifts(status, search, page, PAGE_SIZE)
      if (request !== latestRequest.current) return
      if (result.items.length === 0 && page > 1) {
        setPage(page - 1)
        return
      }
      setGifts(result.items)
      setTotal(result.total)
    } catch (err) {
      if (request !== latestRequest.current) return
      if (err instanceof Error && err.message === 'UNAUTHORIZED') {
        handleUnauthorized()
      } else {
        const message = err instanceof Error ? err.message : 'Ошибка загрузки'
        logger.error('admin_gifts_load_error', { error_message: message })
        setListError(message)
      }
    } finally {
      if (request === latestRequest.current) setLoading(false)
    }
  }, [status, search, page, handleUnauthorized])

  useEffect(() => { loadGifts() }, [loadGifts])

  /** An action can outlive a tab change, so it must reload the list shown now, not then. */
  const reloadCurrent = useRef(loadGifts)
  useEffect(() => { reloadCurrent.current = loadGifts }, [loadGifts])

  const showPage = (nextPage: number) => {
    setPage(nextPage)
    setPending(null)
    setActionError(null)
  }

  const applySearch = (value: string) => {
    setSearchInput(value)
    setSearch(value)
    showPage(1)
  }

  const showIssued = (gift: AdminGiftDTO) => {
    setIssued(gift)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleAction = async (gift: AdminGiftDTO, action: GiftAction) => {
    setBusyId(gift.id)
    setActionError(null)
    try {
      if (action === 'confirm') {
        const confirmed = await adminConfirmGift(gift.id)
        // "used" = someone spent it meanwhile: there is nothing to send to the buyer
        if (confirmed.status !== 'used') showIssued(confirmed)
      } else {
        if (action === 'delete') await adminDeleteGift(gift.id)
        else await adminSetGiftUsed(gift.id, action === 'use')
        setIssued(current => (current?.id === gift.id ? null : current))
      }
      logger.info(`admin_gift_${action}`, { giftId: gift.id })
    } catch (err) {
      if (err instanceof Error && err.message === 'UNAUTHORIZED') {
        handleUnauthorized()
        return
      }
      const message = err instanceof Error ? err.message : 'Ошибка'
      logger.error('admin_gift_action_error', { giftId: gift.id, action, error_message: message })
      setActionError({ id: gift.id, message })
    } finally {
      setPending(null)
      setBusyId(null)
    }
    // After an error too: the card may be outdated (e.g. paid via Telegram meanwhile).
    await reloadCurrent.current()
  }

  const openForm = (gift: AdminGiftDTO | null) => {
    setEditing(gift)
    setSaveError(null)
    setForm(gift
      ? {
          buyerContact: gift.buyerContact,
          tariff: gift.tariff,
          // The public wizard stores false for rooms that the tariff already includes
          ...giftServicesForTariff(
            {
              hasSauna: gift.hasSauna,
              hasSecretRoom: gift.hasSecretRoom,
              hasAdditionalBedroom: gift.hasAdditionalBedroom,
              hasBathTub: gift.hasBathTub,
            },
            gift.tariff,
            gift.tariff,
          ),
          price: String(gift.price),
          dateExpired: gift.dateExpired,
          isPaid: gift.status !== 'unpaid',
        }
      : blankForm())
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!form) return
    setSaveLoading(true)
    setSaveError(null)
    const { isPaid, price, ...fields } = form
    const payload = { ...fields, price: Number(price) }
    try {
      if (editing) {
        const updated = await adminUpdateGift(editing.id, payload)
        setIssued(current => (current?.id === updated.id ? updated : current))
        logger.info('admin_gift_update', { giftId: updated.id })
      } else {
        const created = await adminCreateGift({
          ...payload,
          dateExpired: payload.dateExpired || null, // the API rejects an empty string
          isPaid,
        })
        if (isPaid) showIssued(created)
        logger.info('admin_gift_create', { giftId: created.id, isPaid })
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'UNAUTHORIZED') {
        handleUnauthorized()
        return
      }
      const message = err instanceof Error ? err.message : 'Ошибка сохранения'
      logger.error('admin_gift_save_error', { giftId: editing?.id, error_message: message })
      setSaveError(message)
      if (editing) await reloadCurrent.current()
      return
    } finally {
      setSaveLoading(false)
    }
    setForm(null)
    setEditing(null)
    await reloadCurrent.current()
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  // The card with the error can leave the list after a reload: then show the error above it.
  const detachedError = actionError && !gifts.some(g => g.id === actionError.id) ? actionError : null

  return (
    <div className="min-h-screen bg-luxury-gradient text-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex items-center justify-between gap-3 mb-6">
          <div>
            <button
              onClick={() => navigate('/admin')}
              className="text-zinc-500 hover:text-zinc-300 text-xs uppercase tracking-wider
                transition-colors mb-2 flex items-center gap-1">
              ← Бронирования
            </button>
            <div className="w-10 h-px bg-gradient-to-r from-transparent via-yellow-600 to-transparent mb-2" />
            <h1 className="text-xl font-bold text-yellow-600 uppercase tracking-widest">
              Сертификаты
            </h1>
          </div>
          <button
            onClick={() => openForm(null)}
            disabled={form !== null || pricingLoading}
            className="bg-amber-500 hover:bg-amber-400 disabled:bg-zinc-700 disabled:text-zinc-500
              text-black font-bold px-4 py-2 rounded-lg text-sm transition-all whitespace-nowrap">
            + Создать
          </button>
        </div>

        {form && (
          <GiftFormPanel
            form={form}
            editing={editing}
            loading={saveLoading}
            error={saveError}
            onChange={setForm}
            onSave={handleSave}
            onCancel={() => { setForm(null); setEditing(null) }}
          />
        )}

        {issued && <IssuedNotice key={issued.id} gift={issued} onClose={() => setIssued(null)} />}

        <form
          onSubmit={e => { e.preventDefault(); applySearch(searchInput.trim()) }}
          className="flex flex-wrap gap-2 mb-3"
        >
          <input
            type="text"
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            maxLength={100}
            autoComplete="off"
            aria-label="Поиск по коду или контакту"
            placeholder="код или контакт"
            className="flex-1 min-w-[12rem] bg-black/60 border border-zinc-700 rounded-lg px-3 py-2 text-white
              text-sm focus:outline-none focus:border-amber-500/60 placeholder-zinc-600"
          />
          <button type="submit" className={GIFT_BUTTON.main}>Найти</button>
          {(search || searchInput) && (
            <button type="button" onClick={() => applySearch('')} className={GIFT_BUTTON.plain}>Сбросить</button>
          )}
        </form>

        <div className="flex gap-1.5 mb-4 flex-wrap">
          {FILTER_TABS.map(tab => (
            <button
              key={tab.id}
              aria-pressed={status === tab.id}
              onClick={() => { setStatus(tab.id); showPage(1) }}
              className={[
                'text-xs px-3 py-1.5 rounded-lg border transition-all whitespace-nowrap',
                status === tab.id
                  ? 'bg-amber-500/15 border-amber-500/50 text-amber-400'
                  : 'bg-transparent border-zinc-700 text-zinc-500 hover:border-zinc-500',
              ].join(' ')}>
              {tab.label}
            </button>
          ))}
        </div>

        {!loading && !listError && total > 0 && (
          <p className="mb-3 text-zinc-600 text-xs uppercase tracking-widest">
            Всего: {total} · страница {page} из {totalPages}
          </p>
        )}

        {(listError || detachedError) && (
          <div role="alert" className="bg-red-900/20 border border-red-700/30 rounded-xl p-4 mb-4 text-red-400 text-sm text-center">
            {detachedError && <p>Сертификат №{detachedError.id}: {detachedError.message}</p>}
            {listError && <p>{listError}</p>}
          </div>
        )}

        {loading && gifts.length === 0 && (
          <div className="flex items-center justify-center gap-3 py-16 text-zinc-500">
            <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
            <span className="text-sm">Загружаем сертификаты…</span>
          </div>
        )}

        {!loading && !listError && gifts.length === 0 && (
          <div className="text-center py-16 text-zinc-500">
            <p className="text-sm">Сертификатов не найдено</p>
          </div>
        )}

        {/* The list stays in place while reloading, so the page does not jump after an action */}
        {gifts.length > 0 && (
          <div aria-busy={loading} className={`space-y-3 transition-opacity ${loading ? 'opacity-50' : ''}`}>
            {gifts.map(gift => (
              <GiftCard
                key={gift.id}
                gift={gift}
                pending={pending?.id === gift.id ? pending.action : null}
                busy={loading || saveLoading || busyId !== null}
                error={actionError?.id === gift.id ? actionError.message : null}
                onAsk={action => {
                  setPending(action && { id: gift.id, action })
                  setActionError(null)
                }}
                onRun={action => handleAction(gift, action)}
                onEdit={() => openForm(gift)}
              />
            ))}
          </div>
        )}

        {total > PAGE_SIZE && (
          <div className="flex items-center justify-center gap-3 mt-6">
            <button onClick={() => showPage(page - 1)} disabled={loading || page === 1} className={GIFT_BUTTON.plain}>
              ← Назад
            </button>
            <span className="text-zinc-500 text-sm">{page} / {totalPages}</span>
            <button
              onClick={() => showPage(page + 1)}
              disabled={loading || page >= totalPages}
              className={GIFT_BUTTON.plain}
            >
              Вперёд →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
