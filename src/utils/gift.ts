import type { AdminGiftDTO, AdminGiftServices, AdminGiftStatus } from '../services/adminApi'
import type { GiftTariffType } from '../types/gift.types'
import {
  TARIFFS_WITH_ALL_ROOMS,
  TARIFFS_WITH_SAUNA_INCLUDED,
  getTariffConfig,
  getTariffOptions,
} from './booking'
import { formatFullDate } from './review'

export const GIFT_STATUS_BADGE: Record<AdminGiftStatus, { label: string; className: string }> = {
  unpaid: { label: 'Ждёт оплаты', className: 'bg-yellow-900/40 text-yellow-400 border-yellow-700/40' },
  active: { label: 'Действует', className: 'bg-emerald-900/40 text-emerald-400 border-emerald-700/40' },
  used: { label: 'Использован', className: 'bg-zinc-800 text-zinc-500 border-zinc-700' },
  expired: { label: 'Истёк', className: 'bg-red-900/40 text-red-400 border-red-700/40' },
}

const BUTTON = 'px-3 py-2 rounded-lg border text-sm font-semibold transition-all disabled:opacity-50'

/** Button styles shared by the admin gift page and its cards. */
export const GIFT_BUTTON = {
  plain: `${BUTTON} border-zinc-700 text-zinc-300 hover:border-zinc-500 hover:text-white`,
  main: `${BUTTON} border-amber-500/50 text-amber-400 hover:border-amber-400 hover:bg-amber-500/10`,
  danger: `${BUTTON} border-red-700/50 text-red-400 hover:border-red-500 hover:bg-red-900/20`,
}

export const GIFT_SERVICES: { key: keyof AdminGiftServices; label: string }[] = [
  { key: 'hasSauna', label: 'Сауна' },
  { key: 'hasBathTub', label: 'Банный чан' },
  { key: 'hasSecretRoom', label: 'Секретная комната' },
  { key: 'hasAdditionalBedroom', label: 'Вторая спальня' },
]

/** Services that are part of the tariff itself: always on and never charged. */
export function giftIncludedServices(tariff: GiftTariffType): (keyof AdminGiftServices)[] {
  return [
    ...(TARIFFS_WITH_SAUNA_INCLUDED.includes(tariff) ? (['hasSauna'] as const) : []),
    ...(TARIFFS_WITH_ALL_ROOMS.includes(tariff)
      ? (['hasSecretRoom', 'hasAdditionalBedroom'] as const)
      : []),
  ]
}

/**
 * Services after the admin picks a tariff: included ones are switched on, and those
 * that were on only because the previous tariff included them are switched off.
 */
export function giftServicesForTariff(
  services: AdminGiftServices,
  from: GiftTariffType,
  to: GiftTariffType,
): AdminGiftServices {
  const before = giftIncludedServices(from)
  const after = giftIncludedServices(to)
  const next = { ...services }
  for (const { key } of GIFT_SERVICES) {
    next[key] = after.includes(key) || (services[key] && !before.includes(key))
  }
  return next
}

/** Price by the current price list (the one edited in /admin/prices). */
export function giftListPrice(tariff: GiftTariffType, services: AdminGiftServices): number {
  const config = getTariffConfig(tariff)
  if (!config) return 0
  const included = giftIncludedServices(tariff)
  const servicePrice: Record<keyof AdminGiftServices, number> = {
    hasSauna: config.saunaPrice,
    hasBathTub: config.bathTubPrice,
    hasSecretRoom: config.secretRoomPrice,
    hasAdditionalBedroom: config.extraBedroomPrice,
  }
  return GIFT_SERVICES.reduce(
    (sum, { key }) => (services[key] && !included.includes(key) ? sum + servicePrice[key] : sum),
    config.price,
  )
}

export function giftTariffName(tariff: GiftTariffType): string {
  return getTariffOptions().find(t => t.id === tariff)?.name ?? tariff
}

export function giftServiceLabels(gift: AdminGiftServices & { tariff: GiftTariffType }): string[] {
  const included = giftIncludedServices(gift.tariff)
  return GIFT_SERVICES.filter(s => gift[s.key] || included.includes(s.key)).map(s => s.label)
}

/** Ready-to-send text: the site does not message the buyer itself. */
export function giftBuyerMessage(gift: AdminGiftDTO): string {
  const services = giftServiceLabels(gift)
  return [
    '🎁 Подарочный сертификат Secret House',
    `Код: ${gift.code}`,
    `Тариф: ${giftTariffName(gift.tariff)}`,
    ...(services.length > 0 ? [`Включено: ${services.join(', ')}`] : []),
    `Действует до ${formatFullDate(gift.dateExpired)} включительно`,
    '',
    'При бронировании выберите тариф «Подарочный сертификат» и введите код.',
  ].join('\n')
}
