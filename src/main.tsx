import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource/cormorant/cyrillic-500.css'
import '@fontsource/cormorant/latin-500.css'
import './index.css'
import App from './App.tsx'
import { logger } from './services/logger'
import { getEnv } from './utils/env'
import { LoadingProvider } from './context/LoadingContext'
import { ErrorBoundary } from './components/ErrorBoundary'

// Global error handlers
window.addEventListener('error', (event) => {
  const isCrossOrigin = !event.filename && event.lineno === 0
  if (isCrossOrigin) return // browser extensions or cross-origin scripts — not actionable
  logger.error('uncaught_error', {
    error_message: event.message || '(no message)',
    error_name: event.error?.name ?? 'UnknownError',
    source: event.filename,
    lineno: event.lineno,
    colno: event.colno,
    stack: event.error?.stack,
    page_url: window.location.origin + window.location.pathname,
  })
})

window.addEventListener('unhandledrejection', (event) => {
  const err = event.reason
  logger.error('unhandled_rejection', {
    error_message: err instanceof Error ? err.message : String(err),
    error_name: err instanceof Error ? err.name : typeof err,
    stack: err instanceof Error ? err.stack : undefined,
    page_url: window.location.origin + window.location.pathname,
  })
})

// After a release an open tab may ask for a chunk that no longer exists: load the new version once
window.addEventListener('vite:preloadError', (event) => {
  const RELOAD_KEY = 'chunk-reload-at'
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOAD_KEY) ?? 0) < 60_000) return
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  } catch {
    return // without storage a reload could loop
  }
  event.preventDefault()
  window.location.reload()
})

// Flush logs before the tab closes
window.addEventListener('beforeunload', () => {
  logger.flush()
})

logger.info('app_start', {
  url: window.location.origin + window.location.pathname,
  api_url: getEnv('VITE_API_URL'),
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <LoadingProvider>
          <App />
        </LoadingProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
