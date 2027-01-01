import { useEffect, useState } from 'react'
import { loadPhotoNames } from '../../utils/gallery'
import { getHeroSlides } from '../../utils/heroSlides'

const SLIDE_MS = 6000
const LOAD_DELAY_MS = 2000

/** Calls back a little after the page has loaded, so slides never compete with the page itself. */
function afterPageLoad(callback: () => void): () => void {
  let timer = 0
  const start = () => { timer = window.setTimeout(callback, LOAD_DELAY_MS) }
  if (document.readyState === 'complete') start()
  else window.addEventListener('load', start, { once: true })
  return () => {
    window.removeEventListener('load', start)
    window.clearTimeout(timer)
  }
}

function HeroPhotos() {
  const [slides, setSlides] = useState<string[]>([])
  const [loaded, setLoaded] = useState<Set<string>>(new Set())
  // 0 is the first frame, N is slides[N - 1]
  const [current, setCurrent] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  useEffect(() => {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
    if (connection?.saveData || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let cancelled = false
    const screen = window.matchMedia('(min-width: 768px)').matches ? 'desktop' : 'mobile'
    const cancelWait = afterPageLoad(() => {
      loadPhotoNames()
        .then((names) => { if (!cancelled) setSlides(getHeroSlides(names, screen)) })
        .catch(() => { /* the first frame stays */ })
    })
    return () => {
      cancelled = true
      cancelWait()
    }
  }, [])

  const next = (current + 1) % (slides.length + 1)
  const isNextReady = slides.length > 0 && (next === 0 || loaded.has(slides[next - 1]))

  useEffect(() => {
    if (isPaused || !isNextReady) return
    const id = window.setInterval(() => {
      if (!document.hidden) setCurrent(next)
    }, SLIDE_MS)
    return () => window.clearInterval(id)
  }, [isPaused, isNextReady, next])

  const dropSlide = (src: string) => {
    setSlides((prev) => prev.filter((slide) => slide !== src))
    setCurrent(0)
  }

  return (
    <>
      {/* First frame: nginx serves hero photo number 1 from /data, then white-bedroom__7, then
          the bundled file. Any photo may be there, so the alt text stays general. Preloaded in prerender.tsx. */}
      <picture>
        <source media="(min-width: 768px)" srcSet="/images/hero/hero-desktop.webp" />
        <img
          src="/images/hero/hero-mobile.webp"
          alt="Интерьер Secret House"
          fetchPriority="high"
          className="absolute inset-0 w-full h-full object-cover"
        />
      </picture>

      {slides.map((src, i) => {
        const position = i + 1
        // Load a photo only when its turn is next
        if (position !== next && position !== current && !loaded.has(src)) return null
        return (
          <img
            key={src}
            src={src}
            alt=""
            decoding="async"
            onLoad={() => setLoaded((prev) => new Set(prev).add(src))}
            onError={() => dropSlide(src)}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-[1500ms] ${position === current ? 'opacity-100' : 'opacity-0'}`}
          />
        )
      })}

      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-transparent" />

      {slides.length > 0 && (
        <button
          type="button"
          onClick={() => setIsPaused((paused) => !paused)}
          aria-label={isPaused ? 'Включить смену фото' : 'Остановить смену фото'}
          className="absolute z-10 right-2 top-16 sm:right-6 sm:top-auto sm:bottom-6 w-11 h-11 flex items-center justify-center text-stone-100/80 hover:text-stone-50 transition-colors"
        >
          <svg className="w-5 h-5 drop-shadow" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d={isPaused ? 'M7 4v16l13-8z' : 'M6 4h4v16H6zM14 4h4v16h-4z'} />
          </svg>
        </button>
      )}
    </>
  )
}

export default HeroPhotos
