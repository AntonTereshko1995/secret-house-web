import { useEffect, useRef } from 'react'
import { getEnv } from '../../utils/env'
import { loadYandexMaps } from '../../utils/yandexMaps'
import { logger } from '../../services/logger'
import SectionHeading from '../SectionHeading'

const MAP_LINKS = [
  { href: 'https://yandex.by/maps/-/CHs9n8po', label: 'Яндекс Карты' },
  { href: 'https://maps.app.goo.gl/XiRGji5EBjxRVbP58', label: 'Google Maps' },
]

function Location() {
  const lat = getEnv('VITE_LOCATION_LAT')
  const lon = getEnv('VITE_LOCATION_LON')
  const address = getEnv('VITE_LOCATION_ADDRESS')
  const mapRef = useRef<HTMLDivElement>(null)

  // The map script weighs about 700 KB, so it loads only when the guest scrolls close to it
  useEffect(() => {
    const container = mapRef.current
    if (!container) return
    let cancelled = false
    let map: { destroy: () => void } | undefined

    const showMap = async () => {
      try {
        const ymaps = await loadYandexMaps()
        if (cancelled) return
        const center: [number, number] = [parseFloat(lat), parseFloat(lon)]
        const instance = new ymaps.Map(container, {
          center,
          zoom: 16,
          controls: ['zoomControl', 'fullscreenControl'],
        })
        instance.behaviors.disable('scrollZoom')
        instance.geoObjects.add(new ymaps.Placemark(
          center,
          { balloonContent: address, hintContent: 'Secret House' },
          { preset: 'islands#redHomeIcon' },
        ))
        map = instance
      } catch (error) {
        logger.warn('map_load_failed', { error_message: error instanceof Error ? error.message : String(error) })
      }
    }

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      observer.disconnect()
      void showMap()
    }, { rootMargin: '300px' })
    observer.observe(container)

    return () => {
      cancelled = true
      observer.disconnect()
      map?.destroy()
    }
  }, [lat, lon, address])

  return (
    <section id="location" className="scroll-mt-14 py-16 sm:py-24 bg-zinc-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading title="Как добраться" text={address} />
        <div className="flex flex-wrap gap-3 mb-6">
          {MAP_LINKS.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center h-12 px-6 border border-amber-500 text-amber-400 hover:bg-amber-500 hover:text-black text-base font-semibold transition-colors"
            >
              {label}
            </a>
          ))}
        </div>
        <div ref={mapRef} className="w-full h-[300px] sm:h-[420px] bg-zinc-900" />
      </div>
    </section>
  )
}

export default Location
