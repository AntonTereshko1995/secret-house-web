import type { GalleryItem, RoomCategory } from '../types/gallery.types'

// nginx serves a JSON listing of Amvera storage (/data/) at this URL
// and the files themselves under it (see nginx.conf)
const ROOMS_URL = '/images/rooms/'

export const CATEGORY_LABELS: Record<RoomCategory, string> = {
  'green-bedroom': 'Зеленая спальня',
  'white-bedroom': 'Белая спальня',
  'secret-room': 'Секретная комната',
  'sauna': 'Сауна',
  'first-floor': '1й этаж',
  'first-bathroom': '1-ая ванная',
  'second-bathroom': '2-ая ванная',
  'terrace': 'Терраса',
}

const CATEGORIES = Object.keys(CATEGORY_LABELS) as RoomCategory[]

// "terrace__4.png" → category "terrace", number 4
const IMAGE_RE = /^([a-z-]+)__(\d+)\.(jpe?g|png|webp)$/i
// "terrace__4.sm.webp" / "terrace__4.lg.webp" → light copies made by `npm run images:variants`
const VARIANT_RE = /^([a-z-]+__\d+)\.(sm|lg)\.webp$/i

/** Groups file names like "sauna__2.jpg" into gallery items, ordered by category then number. */
export function parseGalleryFiles(names: string[]): GalleryItem[] {
  const byCategory = new Map<RoomCategory, Array<{ name: string; num: number }>>()
  const files = new Set(names)
  /** URL of the light copy, or of the original when no copy was uploaded. */
  const variantSrc = (name: string, size: 'sm' | 'lg') => {
    const variant = `${name.replace(/\.[^.]+$/, '')}.${size}.webp`
    return ROOMS_URL + encodeURIComponent(files.has(variant) ? variant : name)
  }

  for (const name of names) {
    if (VARIANT_RE.test(name)) continue
    const match = IMAGE_RE.exec(name)
    if (!match) continue
    const category = match[1] as RoomCategory
    if (!(category in CATEGORY_LABELS)) continue
    const photos = byCategory.get(category) ?? []
    photos.push({ name, num: Number(match[2]) })
    byCategory.set(category, photos)
  }

  return CATEGORIES.flatMap((category) => {
    const photos = (byCategory.get(category) ?? []).sort((a, b) => a.num - b.num)
    const label = CATEGORY_LABELS[category]
    return photos.map(({ name, num }, i) => ({
      id: `${category}-${num}`,
      category,
      alt: photos.length > 1 ? `${label} вид ${i + 1}` : label,
      src: variantSrc(name, 'lg'),
      thumb: variantSrc(name, 'sm'),
      featured: i === 0,
    }))
  })
}

let cached: Promise<GalleryItem[]> | null = null

export function loadGallery(): Promise<GalleryItem[]> {
  cached ??= fetch(ROOMS_URL, { headers: { Accept: 'application/json' } })
    .then((res) => {
      if (!res.ok) throw new Error(`Gallery listing failed: ${res.status}`)
      return res.json() as Promise<Array<{ name: string; type: string }>>
    })
    .then((entries) => parseGalleryFiles(entries.filter((e) => e.type === 'file').map((e) => e.name)))
    .catch((error) => {
      cached = null
      throw error
    })
  return cached
}
