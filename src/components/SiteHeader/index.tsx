import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getEnv } from '../../utils/env'
import { getTelegramLink } from '../../utils/telegram'
import { logger } from '../../services/logger'

const SECTIONS = [
  { href: '#rooms', label: 'Дом' },
  { href: '#tariffs', label: 'Тарифы' },
  { href: '#location', label: 'Как добраться' },
]
const PAGES = [
  { to: '/availability', label: 'Свободные даты' },
  { to: '/gift', label: 'Сертификат' },
  { to: '/my-bookings', label: 'Мои брони' },
]

function SiteHeader() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const closeMenu = () => setIsMenuOpen(false)

  useEffect(() => {
    if (!isMenuOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isMenuOpen])

  const contacts = [
    { href: `tel:${getEnv('VITE_PHONE_NUMBER')}`, label: 'Позвонить' },
    { href: `https://t.me/${getEnv('VITE_TELEGRAM_ADMIN')}`, label: 'Написать в Telegram' },
    { href: getTelegramLink(), label: 'Бронь через Telegram-бота' },
  ]

  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-black/85 backdrop-blur-sm border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
        <a href="#top" onClick={closeMenu} className="font-display text-2xl leading-none text-stone-100 whitespace-nowrap">
          Secret House
        </a>

        <nav aria-label="Основная навигация" className="hidden lg:flex items-center gap-7 text-sm text-stone-300">
          {SECTIONS.map(({ href, label }) => (
            <a key={href} href={href} className="hover:text-amber-400 transition-colors">{label}</a>
          ))}
          {PAGES.map(({ to, label }) => (
            <Link key={to} to={to} className="hover:text-amber-400 transition-colors">{label}</Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-3">
          <a
            href={`tel:${getEnv('VITE_PHONE_NUMBER')}`}
            className="hidden sm:block text-sm text-stone-300 hover:text-amber-400 transition-colors"
          >
            {getEnv('VITE_PHONE_NUMBER')}
          </a>
          <Link
            to="/booking"
            onClick={() => logger.info('cta_click', { button: 'book_header' })}
            className="inline-flex items-center h-10 px-4 bg-amber-500 hover:bg-amber-400 text-black text-sm font-semibold transition-colors"
          >
            Забронировать
          </Link>
          <button
            type="button"
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-expanded={isMenuOpen}
            aria-controls="site-menu"
            aria-label={isMenuOpen ? 'Закрыть меню' : 'Открыть меню'}
            className="lg:hidden w-11 h-11 -mr-2 flex items-center justify-center text-stone-100"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
              <path strokeLinecap="round" d={isMenuOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 8h16M4 16h16'} />
            </svg>
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <nav
          id="site-menu"
          aria-label="Меню"
          className="lg:hidden bg-black border-t border-white/10 px-4 sm:px-6 py-4 max-h-[calc(100dvh-3.5rem)] overflow-y-auto"
        >
          <div className="font-display text-3xl text-stone-100">
            {SECTIONS.map(({ href, label }) => (
              <a key={href} href={href} onClick={closeMenu} className="block py-2">{label}</a>
            ))}
            {PAGES.map(({ to, label }) => (
              <Link key={to} to={to} onClick={closeMenu} className="block py-2">{label}</Link>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-white/10 text-base text-amber-400">
            {contacts.map(({ href, label }) => (
              <a key={label} href={href} onClick={closeMenu} className="block py-2.5">{label}</a>
            ))}
          </div>
        </nav>
      )}
    </header>
  )
}

export default SiteHeader
