import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { StrictMode } from 'react'
import App from './App'
import { LoadingProvider } from './context/LoadingContext'
import { PRERENDERED_META, SITE_URL } from './utils/pageMeta'

interface HeadElement {
  type: string
  props: Record<string, string>
}

/** Hero photo must start loading with the HTML: it is the largest element on the page. */
const HERO_PRELOADS: HeadElement[] = [
  { media: '(max-width: 767.98px)', href: '/images/hero/hero-mobile.webp' },
  { media: '(min-width: 768px)', href: '/images/hero/hero-desktop.webp' },
].map(({ media, href }) => ({
  type: 'link',
  props: { rel: 'preload', as: 'image', fetchpriority: 'high', media, href },
}))

function buildHead(url: string) {
  const path = url.replace(/\/+$/, '') || '/'
  const { title, description } = PRERENDERED_META[path] ?? PRERENDERED_META['/']
  const pageUrl = path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}/`
  const meta = (key: 'name' | 'property', name: string, content: string): HeadElement =>
    ({ type: 'meta', props: { [key]: name, content } })

  return {
    lang: 'ru',
    title,
    elements: new Set<HeadElement>([
      { type: 'link', props: { rel: 'canonical', href: pageUrl } },
      meta('name', 'description', description),
      meta('property', 'og:url', pageUrl),
      meta('property', 'og:title', title),
      meta('property', 'og:description', description),
      ...(path === '/' ? HERO_PRELOADS : []),
    ]),
  }
}

export async function prerender({ url }: { url: string }) {
  const html = renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <LoadingProvider>
          <App />
        </LoadingProvider>
      </StaticRouter>
    </StrictMode>
  )

  return {
    html,
    links: new Set(['/availability']),
    head: buildHead(url),
  }
}
