export const SITE_URL = 'https://secrethouse.by'

export interface PageMeta {
  title: string
  description: string
}

const HOME: PageMeta = {
  title: 'Secret House — Закрытый дом для пар посуточно и на часы в Минске',
  description: 'Закрытый дом для пар в Минске: Red Room, сауна, банный чан. Аренда на сутки и на часы, полная анонимность, бронирование онлайн.',
}

/** Pages that are built as separate HTML files and may be indexed. */
export const PRERENDERED_META: Record<string, PageMeta> = {
  '/': HOME,
  '/availability': {
    title: 'Свободные даты — Secret House, дом для двоих в Минске',
    description: 'Календарь свободных дат и времени заезда в Secret House. Выберите день и забронируйте дом для двоих в Минске онлайн.',
  },
}

const TITLES: Record<string, string> = {
  '/booking': 'Бронирование — Secret House',
  '/booking/success': 'Бронирование оформлено — Secret House',
  '/gift': 'Подарочный сертификат — Secret House',
}

export function getPageTitle(pathname: string): string {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (PRERENDERED_META[path]) return PRERENDERED_META[path].title
  if (path.startsWith('/my-bookings')) return 'Мои бронирования — Secret House'
  if (path.startsWith('/admin')) return 'Админка — Secret House'
  return TITLES[path] ?? HOME.title
}
