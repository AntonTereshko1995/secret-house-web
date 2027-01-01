import { useState } from 'react'
import type { AdminGiftDTO } from '../services/adminApi'
import {
  GIFT_BUTTON,
  GIFT_STATUS_BADGE,
  giftBuyerMessage,
  giftServiceLabels,
  giftTariffName,
} from '../utils/gift'
import { formatFullDate, parseDateOnly } from '../utils/review'

export type GiftAction = 'confirm' | 'use' | 'return' | 'delete'

const ACTIONS: Record<GiftAction, { label: string; question: string; yes: string }> = {
  confirm: {
    label: 'Подтвердить оплату',
    question: 'Код начнёт работать сразу. Оплата пришла?',
    yes: 'Да, подтвердить',
  },
  use: { label: 'Отметить использованным', question: 'Код перестанет работать.', yes: 'Да, использован' },
  return: { label: 'Вернуть в работу', question: 'Код снова заработает.', yes: 'Да, вернуть' },
  delete: { label: 'Удалить', question: '', yes: 'Да, удалить' },
}

function isPastDay(day: string): boolean {
  const end = parseDateOnly(day)
  return end !== null && end.setHours(23, 59, 59) < Date.now()
}

function actionQuestion(gift: AdminGiftDTO, action: GiftAction): string {
  if (action === 'delete') return `Сертификат №${gift.id} будет удалён навсегда.`
  const { question } = ACTIONS[action]
  return action === 'return' && isPastDay(gift.dateExpired)
    ? `${question} Срок уже истёк — после возврата продлите его.`
    : question
}

function CopyButton({ text, label, className }: { text: string; label: string; className: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const el = document.createElement('textarea')
      el.value = text
      el.style.position = 'fixed'
      el.style.opacity = '0'
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <button type="button" onClick={handleCopy} className={className}>
      {copied ? '✓ Скопировано' : label}
    </button>
  )
}

interface GiftCardProps {
  gift: AdminGiftDTO
  pending: GiftAction | null
  busy: boolean
  error: string | null
  onAsk: (action: GiftAction | null) => void
  onRun: (action: GiftAction) => void
  onEdit: () => void
}

export function GiftCard({ gift, pending, busy, error, onAsk, onRun, onEdit }: GiftCardProps) {
  const badge = GIFT_STATUS_BADGE[gift.status]
  const services = giftServiceLabels(gift)
  const liveBooking = gift.bookings.find(b => !b.isCanceled)

  const actionButton = (action: GiftAction, className: string) => (
    <button type="button" disabled={busy} onClick={() => onAsk(action)} className={className}>
      {ACTIONS[action].label}
    </button>
  )

  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-4">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
          <span className="font-mono font-bold text-amber-400 text-sm break-all">{gift.code}</span>
          <CopyButton
            text={gift.code}
            label="Копировать"
            className="text-xs text-zinc-500 hover:text-zinc-300 underline underline-offset-2"
          />
        </div>
        <span className={`text-xs px-2 py-0.5 rounded-full border whitespace-nowrap ${badge.className}`}>
          {badge.label}
        </span>
      </div>

      <div className="flex items-start justify-between gap-3 text-sm">
        <p className="text-white min-w-0 break-words">
          {gift.buyerContact}
          <span className="text-zinc-500"> · №{gift.id}</span>
        </p>
        <span className="text-yellow-500 font-bold whitespace-nowrap">{gift.price} BYN</span>
      </div>
      <p className="text-zinc-400 text-sm mt-1">
        {[giftTariffName(gift.tariff), services.join(', ')].filter(Boolean).join(' · ')}
      </p>
      <p className="text-zinc-500 text-xs mt-1">Действует до {formatFullDate(gift.dateExpired)}</p>
      {gift.bookings.map(b => (
        <p key={b.bookingId} className="text-zinc-500 text-xs mt-1">
          Бронь #{b.bookingId} · {formatFullDate(b.startDate)}{b.isCanceled && ' · отменена'}
        </p>
      ))}

      {error && <p role="alert" className="text-red-400 text-sm mt-3">{error}</p>}

      {pending ? (
        <div className="mt-3 border-t border-zinc-800 pt-3">
          <p className="text-zinc-300 text-sm mb-2">{actionQuestion(gift, pending)}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => onRun(pending)}
              className={pending === 'delete' ? GIFT_BUTTON.danger : GIFT_BUTTON.main}
            >
              {busy ? 'Сохранение…' : ACTIONS[pending].yes}
            </button>
            <button type="button" disabled={busy} onClick={() => onAsk(null)} className={GIFT_BUTTON.plain}>
              Назад
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {gift.status === 'unpaid' && actionButton('confirm', GIFT_BUTTON.main)}
          {gift.status === 'active' && (
            <CopyButton
              text={giftBuyerMessage(gift)}
              label="Скопировать сообщение для покупателя"
              className={GIFT_BUTTON.main}
            />
          )}
          {gift.status !== 'used' && (
            <button type="button" disabled={busy} onClick={onEdit} className={GIFT_BUTTON.plain}>
              Изменить
            </button>
          )}
          {(gift.status === 'active' || gift.status === 'expired') && actionButton('use', GIFT_BUTTON.plain)}
          {gift.status === 'unpaid' && gift.bookings.length === 0 && actionButton('delete', GIFT_BUTTON.danger)}
          {gift.status === 'used' && (liveBooking
            ? <p className="text-zinc-500 text-sm">Чтобы вернуть, отмените бронь #{liveBooking.bookingId}</p>
            : actionButton('return', GIFT_BUTTON.plain))}
        </div>
      )}
    </div>
  )
}

/** Shown above the list: the card itself may have just left the current tab. */
export function IssuedNotice({ gift, onClose }: { gift: AdminGiftDTO; onClose: () => void }) {
  const active = gift.status === 'active'
  return (
    <div role="status" className="bg-emerald-900/20 border border-emerald-700/40 rounded-xl p-4 mb-4">
      <p className="text-emerald-300 text-sm">
        {active
          ? 'Сертификат действует. Сайт не отправляет код покупателю — скопируйте сообщение.'
          : `Оплата сертификата №${gift.id} отмечена, но срок уже истёк: код не работает. Продлите его.`}
      </p>
      <p className="font-mono text-amber-400 text-sm break-all mt-1">{gift.code}</p>
      <div className="flex flex-wrap gap-2 mt-3">
        {active && (
          <CopyButton
            text={giftBuyerMessage(gift)}
            label="Скопировать сообщение для покупателя"
            className={GIFT_BUTTON.main}
          />
        )}
        <button type="button" onClick={onClose} className={GIFT_BUTTON.plain}>Закрыть</button>
      </div>
    </div>
  )
}
