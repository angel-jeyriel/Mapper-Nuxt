import type { ParcelGeometry } from '~/types/parcel'

export interface LiveMapperCorner {
  coordinates: [longitude: number, latitude: number]
  accuracyM: number
  capturedAt: string
}

export type LiveMapperStatus = 'idle' | 'locating' | 'ready' | 'error' | 'finished'

export function useLiveMapper() {
  const status = ref<LiveMapperStatus>('idle')
  const latestCorner = ref<LiveMapperCorner | null>(null)
  const corners = ref<LiveMapperCorner[]>([])
  const error = ref('')
  let watchId: number | null = null

  function stopWatching() {
    if (watchId !== null && import.meta.client && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchId)
      watchId = null
    }
  }

  function start() {
    if (!import.meta.client) return

    if (!window.isSecureContext) {
      status.value = 'error'
      error.value = 'Live Mapper needs a secure page. Open Mapper over HTTPS, then allow location access.'
      return
    }

    if (!navigator.geolocation) {
      status.value = 'error'
      error.value = 'This browser does not provide device location.'
      return
    }

    stopWatching()
    error.value = ''
    status.value = 'locating'
    watchId = navigator.geolocation.watchPosition(
      (position) => {
        latestCorner.value = {
          coordinates: [position.coords.longitude, position.coords.latitude],
          accuracyM: position.coords.accuracy,
          capturedAt: new Date(position.timestamp).toISOString()
        }
        status.value = 'ready'
        error.value = ''
      },
      (failure) => {
        status.value = 'error'
        error.value = failure.code === failure.PERMISSION_DENIED
          ? 'Location access was denied. Allow location access in your browser settings to use Live Mapper.'
          : failure.code === failure.POSITION_UNAVAILABLE
            ? 'The device could not get a location fix. Move to a clearer area and try again.'
            : 'Getting a location fix took too long. Try again when the device has a clearer view of the sky.'
        stopWatching()
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 }
    )
  }

  function markCorner() {
    if (!latestCorner.value) {
      error.value = 'Wait for a location fix before marking a corner.'
      return false
    }

    const [longitude, latitude] = latestCorner.value.coordinates
    if (corners.value.some((corner) => corner.coordinates[0] === longitude && corner.coordinates[1] === latitude)) {
      error.value = 'That location matches the previous corner. Wait for a new fix or move slightly before marking it.'
      return false
    }

    corners.value.push({ ...latestCorner.value, coordinates: [...latestCorner.value.coordinates] })
    error.value = ''
    return true
  }

  function undoCorner() {
    corners.value.pop()
    error.value = ''
  }

  function clearCorners() {
    corners.value = []
    latestCorner.value = null
    error.value = ''
    status.value = 'idle'
    stopWatching()
  }

  function finish(): ParcelGeometry | null {
    const unique = new Set(corners.value.map(({ coordinates }) => `${coordinates[0]},${coordinates[1]}`))
    if (unique.size < 3) {
      error.value = 'Mark at least three distinct corners before finishing the boundary.'
      return null
    }

    const first = corners.value[0]!.coordinates
    const ring = [...corners.value.map(({ coordinates }) => [...coordinates] as [number, number]), [...first] as [number, number]]
    stopWatching()
    status.value = 'finished'
    error.value = ''
    return { type: 'Polygon', coordinates: [ring] }
  }

  return { status, latestCorner, corners, error, start, stopWatching, markCorner, undoCorner, clearCorners, finish }
}
