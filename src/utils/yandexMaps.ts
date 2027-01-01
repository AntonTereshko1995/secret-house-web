const SCRIPT_URL = 'https://api-maps.yandex.ru/2.1/?apikey=&lang=ru_RU'

let loading: Promise<Window['ymaps']> | null = null

/** Loads the Yandex Maps API once, on first use. A failed load can be retried. */
export function loadYandexMaps(): Promise<Window['ymaps']> {
  loading ??= new Promise<Window['ymaps']>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => window.ymaps.ready(() => resolve(window.ymaps))
    script.onerror = () => {
      script.remove()
      loading = null
      reject(new Error('Yandex Maps script failed to load'))
    }
    document.head.append(script)
  })
  return loading
}
