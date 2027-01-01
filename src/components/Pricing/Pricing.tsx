import { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePricingContext } from '../../context/PricingContext'
import { hasAdvanceBookingRule } from '../../utils/tariffRules'
import { bookingLink } from '../../utils/bookingEntry'
import { logger } from '../../services/logger'
import SectionHeading from '../SectionHeading'
import type { TariffConfig, TariffType } from '../../types/booking.types'

type FeatureItem = string | ((config: TariffConfig) => string | null)

function priced(
  label: string,
  key: keyof TariffConfig,
  opts?: { includedText?: string; skipIfZero?: boolean }
): FeatureItem {
  return (config: TariffConfig) => {
    const price = config[key] as number
    if (price === 0) {
      if (opts?.skipIfZero) return null
      return opts?.includedText ?? label
    }
    return `${label} +${price} BYN`
  }
}

const INCOGNITO_TARIFFS = [
  {
    id: 'incognito-daily',
    name: 'Инкогнито Суточно',
    duration: '24 часа',
    features: [
      'до 6 гостей',
      'Вино и лёгкие закуски',
      priced('Сауна', 'saunaPrice', { includedText: 'Сауна' }),
      priced('Банный чан', 'bathTubPrice', { skipIfZero: true }),
      priced('Фотосессия', 'photoshootPrice', { includedText: 'Фотосессия включена' }),
      'Трансфер',
      'Полная конфиденциальность',
    ] as FeatureItem[],
  },
  {
    id: 'incognito-12h',
    name: 'Инкогнито 12 часов',
    duration: '12 часов',
    features: [
      'до 6 гостей',
      'Вино и лёгкие закуски',
      priced('Сауна', 'saunaPrice', { includedText: 'Сауна' }),
      priced('Банный чан', 'bathTubPrice', { skipIfZero: true }),
      'Трансфер',
      'Полная конфиденциальность',
    ] as FeatureItem[],
  },
  {
    id: 'incognito-work',
    name: 'Инкогнито Рабочий',
    duration: '11 часов · будни',
    features: [
      'до 6 гостей',
      'Вино и лёгкие закуски',
      priced('Сауна', 'saunaPrice', { includedText: 'Сауна' }),
      priced('Банный чан', 'bathTubPrice', { skipIfZero: true }),
      'Трансфер',
      'Полная конфиденциальность',
    ] as FeatureItem[],
  },
]

const STANDARD_TARIFFS = [
  {
    id: 'daily-3plus',
    name: 'Суточно от 3 человек',
    duration: '24 часа',
    features: [
      '3–6 гостей',
      priced('Сауна', 'saunaPrice', { skipIfZero: true }),
      priced('Банный чан', 'bathTubPrice', { skipIfZero: true }),
      priced('Фотосессия', 'photoshootPrice', { skipIfZero: true }),
    ] as FeatureItem[],
  },
  {
    id: 'daily-couple',
    name: 'Суточно для двоих',
    duration: '24 часа',
    features: [
      (c: TariffConfig) => `2 гостя (+${c.extraPeoplePrice} за доп.)`,
      priced('Сауна', 'saunaPrice', { skipIfZero: true }),
      priced('Банный чан', 'bathTubPrice', { skipIfZero: true }),
      priced('Фотосессия', 'photoshootPrice', { skipIfZero: true }),
    ] as FeatureItem[],
  },
  {
    id: '12h-standard',
    name: '12 часов',
    duration: '12 часов',
    features: [
      (c: TariffConfig) => `2 гостя (+${c.extraPeoplePrice} за доп.)`,
      priced('Сауна', 'saunaPrice', { skipIfZero: true }),
      priced('Банный чан', 'bathTubPrice', { skipIfZero: true }),
      priced('Секретная комната', 'secretRoomPrice', { skipIfZero: true }),
      priced('Обе спальные комнаты', 'extraBedroomPrice', { skipIfZero: true }),
    ] as FeatureItem[],
  },
  {
    id: 'work-standard',
    name: 'Рабочий',
    duration: '11 часов · будни',
    features: [
      (c: TariffConfig) => `2 гостя (+${c.extraPeoplePrice} за доп.)`,
      priced('Сауна', 'saunaPrice', { skipIfZero: true }),
      priced('Банный чан', 'bathTubPrice', { skipIfZero: true }),
      priced('Секретная комната', 'secretRoomPrice', { skipIfZero: true }),
      priced('Обе спальные комнаты', 'extraBedroomPrice', { skipIfZero: true }),
    ] as FeatureItem[],
  },
]

interface TariffCardProps {
  id: string
  name: string
  duration: string
  features: FeatureItem[]
  incognito?: boolean
}

function TariffCard({ id, name, duration, features, incognito }: TariffCardProps) {
  const { tariffConfig, isWeekend12hRuleActive } = usePricingContext()
  const [isOpen, setIsOpen] = useState(false)
  const config = tariffConfig[id as TariffType]
  const price = config?.price ?? 0

  const resolvedFeatures = features
    .map(f => (typeof f === 'function' ? f(config!) : f))
    .filter((f): f is string => f !== null)
  if (hasAdvanceBookingRule(id, isWeekend12hRuleActive)) {
    resolvedFeatures.unshift('Пт и сб — только в день заезда')
  }

  return (
    <div className={`flex flex-col p-5 sm:p-6 bg-zinc-900 border ${incognito ? 'border-amber-500/50' : 'border-white/10'}`}>
      <div className="flex items-start justify-between gap-4 sm:flex-col sm:gap-3">
        <div>
          <h3 className="text-lg font-semibold text-stone-100 leading-snug">{name}</h3>
          <p className="mt-1 text-sm text-stone-400">{duration}</p>
        </div>
        <p className="whitespace-nowrap text-stone-50">
          <span className="font-display text-4xl sm:text-5xl leading-none">{price}</span>
          <span className="ml-1.5 text-sm text-stone-400">BYN</span>
        </p>
      </div>

      {/* Phones show the list on demand: seven open cards took four screens */}
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-controls={`tariff-${id}`}
        className="sm:hidden self-start py-2.5 text-sm text-amber-400 underline underline-offset-4"
      >
        {isOpen ? 'Свернуть' : 'Что входит и доплаты'}
      </button>
      <ul id={`tariff-${id}`} className={`${isOpen ? 'block' : 'hidden'} sm:block flex-1 space-y-2 sm:mt-5 mb-4 sm:mb-6`}>
        {resolvedFeatures.map((f) => (
          <li key={f} className="flex items-start gap-2 text-sm text-stone-300">
            <svg className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            {f}
          </li>
        ))}
      </ul>

      <Link
        to={bookingLink({ tariff: id as TariffType })}
        onClick={() => logger.info('cta_click', { button: 'book_tariff', tariff: id })}
        aria-label={`Забронировать тариф «${name}»`}
        className={`flex items-center justify-center h-12 text-base font-semibold transition-colors ${
          incognito
            ? 'bg-amber-500 hover:bg-amber-400 text-black'
            : 'border border-amber-500 text-amber-400 hover:bg-amber-500 hover:text-black'
        }`}
      >
        Забронировать
      </Link>
    </div>
  )
}

function Pricing() {
  return (
    <section id="tariffs" className="scroll-mt-14 py-16 sm:py-24 bg-zinc-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          title="Тарифы"
          text="Цены указаны для выходных и праздников, в будни действуют скидки. Дополнительный час стоит 30 BYN."
        />

        <h3 className="mb-4 text-xl font-semibold text-stone-100">Инкогнито, полная конфиденциальность</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-12">
          {INCOGNITO_TARIFFS.map((t) => (
            <TariffCard key={t.id} {...t} incognito />
          ))}
        </div>

        <h3 className="mb-4 text-xl font-semibold text-stone-100">Стандартные тарифы</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {STANDARD_TARIFFS.map((t) => (
            <TariffCard key={t.id} {...t} />
          ))}
        </div>
      </div>
    </section>
  )
}

export default Pricing
