import { describe, expect, it } from 'vitest'
import { getHeroSlides } from './heroSlides'

const rooms = ['sauna__3.jpg', 'sauna__3.sm.webp', 'sauna__3.lg.webp', 'terrace__4.png', 'logo.png']

describe('getHeroSlides', () => {
  it('uses room photos that exist, light copies first', () => {
    expect(getHeroSlides(rooms, 'mobile')).toEqual(['/images/rooms/terrace__4.png', '/images/rooms/sauna__3.lg.webp'])
    expect(getHeroSlides(rooms, 'desktop')).toEqual(['/images/rooms/sauna__3.lg.webp'])
    expect(getHeroSlides([], 'mobile')).toEqual([])
  })

  it('takes the phone crop on phones only', () => {
    const names = [...rooms, 'sauna__3.phone.webp']
    expect(getHeroSlides(names, 'mobile')).toContain('/images/rooms/sauna__3.phone.webp')
    expect(getHeroSlides(names, 'desktop')).toEqual(['/images/rooms/sauna__3.lg.webp'])
  })

  it('prefers uploaded hero photos and leaves number 1 to the first frame', () => {
    const names = [...rooms, 'hero__10.jpg', 'hero__2.jpg', 'hero__1.jpg', 'hero__2.lg.webp', 'hero__2.sm.webp']
    expect(getHeroSlides(names, 'mobile')).toEqual(['/images/rooms/hero__2.lg.webp', '/images/rooms/hero__10.jpg'])
  })

  it('prefers a set made for the screen', () => {
    const names = ['hero__1.jpg', 'hero__2.jpg', 'hero-mobile__1.jpg', 'hero-mobile__2.jpg']
    expect(getHeroSlides(names, 'mobile')).toEqual(['/images/rooms/hero-mobile__2.jpg'])
    expect(getHeroSlides(names, 'desktop')).toEqual(['/images/rooms/hero__2.jpg'])
  })

  it('shows one still photo when only one is uploaded', () => {
    expect(getHeroSlides([...rooms, 'hero__1.jpg'], 'desktop')).toEqual([])
  })
})
