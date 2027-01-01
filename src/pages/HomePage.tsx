import Hero from '../components/Hero'
import GalleryPreview from '../components/GalleryPreview'
import Amenities from '../components/Amenities'
import Pricing from '../components/Pricing'
import GuestReviews from '../components/GuestReviews'
import Location from '../components/Location'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import type { RoomCategory } from '../types/gallery.types'

interface HomePageProps {
  onOpenGallery: (category?: RoomCategory) => void
}

function HomePage({ onOpenGallery }: HomePageProps) {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <GalleryPreview onOpenFullGallery={onOpenGallery} />
        <Pricing />
        <Amenities />
        <GuestReviews />
        <Location />
      </main>
      <SiteFooter />
    </>
  )
}

export default HomePage
