import { Link } from 'react-router-dom'
import { getTelegramLink } from '../../utils/telegram'
import { logger } from '../../services/logger'
import HeroPhotos from './HeroPhotos'
import { usePricingContext } from '../../context/PricingContext'

function Hero() {
  const { tariffConfig } = usePricingContext()
  const minPrice = Math.min(...Object.values(tariffConfig).map((t) => t.price).filter((price) => price > 0))

  return (
    <section id="top" className="relative flex items-end min-h-[92svh] overflow-hidden bg-black">
      <HeroPhotos />

      <div className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-12 sm:pb-20">
        <h1 className="font-display text-stone-50 text-[2.75rem] sm:text-7xl lg:text-8xl leading-[0.95] max-w-4xl text-balance">
          Закрытый дом для&nbsp;двоих в&nbsp;Минске
        </h1>
        <p className="mt-5 text-lg sm:text-xl text-stone-200 max-w-xl leading-relaxed">
          Red Room, сауна и чан под открытым небом. Полная анонимность, на несколько часов или на сутки.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
          <Link
            to="/booking"
            onClick={() => logger.info('cta_click', { button: 'book_online' })}
            className="inline-flex items-center justify-center h-14 px-8 bg-amber-500 hover:bg-amber-400 text-black text-base font-semibold transition-colors"
          >
            Забронировать от {minPrice} BYN
          </Link>
          <div className="flex justify-center gap-6">
            <Link
              to="/availability"
              onClick={() => logger.info('cta_click', { button: 'availability' })}
              className="inline-flex items-center justify-center h-12 text-base text-stone-100 underline underline-offset-8 decoration-amber-500 hover:text-amber-400 transition-colors"
            >
              Свободные даты
            </Link>
            <a
              href={getTelegramLink()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => logger.info('cta_click', { button: 'book_telegram' })}
              className="inline-flex items-center justify-center h-12 text-base text-stone-100 underline underline-offset-8 decoration-amber-500 hover:text-amber-400 transition-colors"
            >
              Бронь в Telegram
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Hero
