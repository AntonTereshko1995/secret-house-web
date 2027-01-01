import { useEffect, useMemo, useState } from 'react'
import type { GalleryItem, RoomCategory } from '../../types/gallery.types'
import { CATEGORY_LABELS, loadGallery } from '../../utils/gallery'
import SectionHeading from '../SectionHeading'

interface GalleryPreviewProps {
  onOpenFullGallery: (category?: RoomCategory) => void
}

const ROOMS_ON_PAGE: RoomCategory[] = [
  'white-bedroom', 'secret-room', 'sauna', 'terrace', 'green-bedroom', 'first-floor',
]
/** Photo that shows the room best; without an entry the tile uses photo number 1. */
const COVERS: Partial<Record<RoomCategory, string>> = { 'white-bedroom': 'white-bedroom-4' }
const TILE_CLASS = 'relative block w-full aspect-[3/4] overflow-hidden bg-zinc-900'

function GalleryPreview({ onOpenFullGallery }: GalleryPreviewProps) {
  const [images, setImages] = useState<GalleryItem[] | null>(null)
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set())

  useEffect(() => {
    loadGallery()
      .then(setImages)
      .catch((error) => {
        console.error('Failed to load gallery:', error)
        setImages([])
      })
  }, [])

  const rooms = useMemo(
    () => ROOMS_ON_PAGE
      .map((category) => (images ?? []).filter((i) => i.category === category && !failedImages.has(i.id)))
      .filter((photos) => photos.length > 0),
    [images, failedImages],
  )

  return (
    <section id="rooms" className="scroll-mt-14 py-16 sm:py-24 bg-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading title="Дом изнутри" text="Нажмите на комнату, чтобы рассмотреть её ближе." />

        {images !== null && rooms.length === 0 ? (
          <p className="text-stone-400">Фотографии скоро появятся</p>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4">
            {images === null
              ? ROOMS_ON_PAGE.map((category) => <div key={category} className={TILE_CLASS} />)
              : rooms.map((photos) => {
                  const cover = photos.find((photo) => photo.id === COVERS[photo.category]) ?? photos[0]
                  return (
                    <button
                      key={cover.category}
                      type="button"
                      onClick={() => onOpenFullGallery(cover.category)}
                      className={`${TILE_CLASS} group text-left cursor-pointer`}
                    >
                      <img
                        src={cover.thumb}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        onError={() => setFailedImages((prev) => new Set(prev).add(cover.id))}
                      />
                      <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                      <span className="absolute inset-x-3 bottom-3 sm:inset-x-5 sm:bottom-5">
                        <span className="block font-display text-2xl sm:text-3xl leading-tight text-stone-50">
                          {CATEGORY_LABELS[cover.category]}
                        </span>
                        <span className="block text-sm text-stone-300">{photos.length} фото</span>
                      </span>
                    </button>
                  )
                })}
          </div>
        )}

        {rooms.length > 0 && (
          <button
            type="button"
            onClick={() => onOpenFullGallery()}
            className="mt-8 h-12 px-6 border border-amber-500 text-amber-400 hover:bg-amber-500 hover:text-black text-base font-semibold transition-colors"
          >
            Смотреть все фото
          </button>
        )}
      </div>
    </section>
  )
}

export default GalleryPreview
