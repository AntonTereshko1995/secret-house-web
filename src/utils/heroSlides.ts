import { photoUrl } from './gallery'

export type HeroScreen = 'mobile' | 'desktop'

/**
 * Room photos that work on the first screen, used until hero photos are uploaded.
 * The default first frame is white-bedroom__7 (see nginx.conf), so it is not repeated here.
 */
const DEFAULT_SLIDES: Record<HeroScreen, string[]> = {
  mobile: ['terrace__4', 'sauna__3', 'secret-room__8', 'first-floor__3'],
  desktop: ['sauna__3', 'first-floor__3', 'second-bathroom__1', 'secret-room__2'],
}

const HERO_RE = /^(hero(?:-mobile|-desktop)?)__(\d+)\.(jpe?g|png|webp)$/i

/**
 * Photos that follow the first frame, taken from the /data listing:
 * hero-mobile__N / hero-desktop__N, then hero__N for both screens, then room photos.
 * Number 1 of an uploaded set is the first frame itself: nginx serves it (see nginx.conf).
 */
export function getHeroSlides(names: string[], screen: HeroScreen): string[] {
  const files = new Set(names)
  const size = screen === 'mobile' ? 'phone' : 'lg'

  for (const prefix of [`hero-${screen}`, 'hero']) {
    const uploaded = names
      .map((name) => ({ name, match: HERO_RE.exec(name) }))
      .filter(({ match }) => match?.[1].toLowerCase() === prefix)
      .map(({ name, match }) => ({ name, num: Number(match![2]) }))
      .sort((a, b) => a.num - b.num)
    if (uploaded.length > 0) {
      return uploaded.filter(({ num }) => num !== 1).map(({ name }) => photoUrl(files, name, size))
    }
  }

  return DEFAULT_SLIDES[screen].flatMap((photo) => {
    const name = ['jpg', 'jpeg', 'png', 'webp'].map((ext) => `${photo}.${ext}`).find((file) => files.has(file))
    return name ? [photoUrl(files, name, size)] : []
  })
}
