import { Link } from 'react-router-dom'
import { getEnv } from '../../utils/env'

const linkClass = 'inline-block py-2 hover:text-amber-400 transition-colors'

function SiteFooter() {
  const social = [
    { href: `https://t.me/${getEnv('VITE_TELEGRAM_ADMIN')}`, label: 'Telegram администратора' },
    { href: `https://t.me/${getEnv('VITE_TELEGRAM_CHANNEL')}`, label: 'Telegram-канал' },
    { href: 'https://www.instagram.com/sekret_blr', label: 'Instagram' },
    { href: 'https://www.instagram.com/sekret_belarus', label: 'Закрытый Instagram' },
  ]

  return (
    <footer className="bg-black border-t border-white/10 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid gap-8 sm:grid-cols-3 text-base text-stone-300">
        <div>
          <p className="font-display text-3xl text-stone-100">Secret House</p>
          <a href={`tel:${getEnv('VITE_PHONE_NUMBER')}`} className={`${linkClass} mt-2 text-amber-400`}>
            {getEnv('VITE_PHONE_NUMBER')}
          </a>
        </div>
        <ul>
          <li><Link to="/booking" className={linkClass}>Забронировать</Link></li>
          <li><Link to="/availability" className={linkClass}>Свободные даты</Link></li>
          <li><Link to="/gift" className={linkClass}>Подарочный сертификат</Link></li>
          <li><Link to="/my-bookings" className={linkClass}>Мои бронирования</Link></li>
        </ul>
        <ul>
          {social.map(({ href, label }) => (
            <li key={href}>
              <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>{label}</a>
            </li>
          ))}
        </ul>
        <p className="sm:col-span-3 text-sm text-stone-400">© {new Date().getFullYear()} Secret House</p>
      </div>
    </footer>
  )
}

export default SiteFooter
