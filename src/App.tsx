import { Routes, Route, useSearchParams, useNavigate, useLocation } from 'react-router-dom'
import { lazy, Suspense, useEffect } from 'react'
import { logger } from './services/logger'
import HomePage from './pages/HomePage'
import BookingRedirect from './pages/BookingRedirect'
import AvailabilityPage from './pages/AvailabilityPage'
import { getPageTitle } from './utils/pageMeta'
import { PricingProvider } from './context/PricingContext'
import LoadingOverlay from './components/LoadingOverlay/LoadingOverlay'
import type { RoomCategory } from './types/gallery.types'
// Home and availability are prerendered; everything else loads on demand
const BookingWizardPage = lazy(() => import('./pages/BookingWizardPage'))
const BookingSuccessPage = lazy(() => import('./pages/BookingSuccessPage'))
const GiftCertificatePage = lazy(() => import('./pages/GiftCertificatePage'))
const MyBookingsPage = lazy(() => import('./pages/MyBookingsPage'))
const BookingDetailPage = lazy(() => import('./pages/BookingDetailPage'))
const ReviewPage = lazy(() => import('./pages/ReviewPage'))
const ReschedulePage = lazy(() => import('./pages/ReschedulePage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))
const AdminPromocodesPage = lazy(() => import('./pages/AdminPromocodesPage'))
const AdminStatisticsPage = lazy(() => import('./pages/AdminStatisticsPage'))
const AdminPricingPage = lazy(() => import('./pages/AdminPricingPage'))
const AdminReviewsPage = lazy(() => import('./pages/AdminReviewsPage'))
const AdminGiftsPage = lazy(() => import('./pages/AdminGiftsPage'))
const FullGallery = lazy(() => import('./components/FullGallery'))

function App() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()

  const isGalleryOpen = searchParams.get('gallery') === 'open'
  const categoryParam = searchParams.get('category')
  const initialCategory = categoryParam as RoomCategory | undefined

  useEffect(() => {
    document.title = getPageTitle(location.pathname)
  }, [location.pathname])

  // Log route changes
  useEffect(() => {
    logger.info('page_view', { path: location.pathname })
  }, [location.pathname])

  const openGallery = (category?: RoomCategory) => {
    logger.info('gallery_open', { category: category ?? 'all' })
    const params = new URLSearchParams()
    params.set('gallery', 'open')
    if (category) {
      params.set('category', category)
    }
    navigate(`?${params.toString()}`, { replace: false })
  }

  const closeGallery = () => {
    logger.info('gallery_close')
    navigate('/', { replace: false })
  }

  // Show gallery overlay only on home page
  const showGallery = location.pathname === '/' && isGalleryOpen

  return (
    <PricingProvider>
    <>
      <LoadingOverlay />
      <div className="min-h-screen bg-black">
        <Suspense fallback={<div className="min-h-screen" />}>
        <Routes>
          <Route path="/" element={<HomePage onOpenGallery={openGallery} />} />
          <Route path="/booking" element={<BookingWizardPage />} />
          <Route path="/booking/success" element={<BookingSuccessPage />} />
          <Route path="/telegram" element={<BookingRedirect />} />
          <Route path="/availability" element={<AvailabilityPage />} />
          <Route path="/gift" element={<GiftCertificatePage />} />
          <Route path="/my-bookings" element={<MyBookingsPage />} />
          <Route path="/my-bookings/:publicId" element={<BookingDetailPage />} />
          <Route path="/my-bookings/:publicId/review" element={<ReviewPage />} />
          <Route path="/my-bookings/:publicId/reschedule" element={<ReschedulePage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/admin/promocodes" element={<AdminPromocodesPage />} />
          <Route path="/admin/statistics" element={<AdminStatisticsPage />} />
          <Route path="/admin/prices" element={<AdminPricingPage />} />
          <Route path="/admin/reviews" element={<AdminReviewsPage />} />
          <Route path="/admin/gifts" element={<AdminGiftsPage />} />
        </Routes>
        </Suspense>
      </div>

      {/* Gallery Modal - only on home page */}
      {showGallery && (
        <Suspense fallback={null}>
        <FullGallery
          isOpen={showGallery}
          onClose={closeGallery}
          initialCategory={initialCategory}
        />
        </Suspense>
      )}
    </>
    </PricingProvider>
  )
}

export default App
