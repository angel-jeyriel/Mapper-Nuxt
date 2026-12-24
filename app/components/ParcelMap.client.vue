<script setup lang="ts">
import { Map as MapLibreMap, NavigationControl } from 'maplibre-gl'
import type { Feature, Polygon } from 'geojson'
import { MaplibreTerradrawControl } from '@watergis/maplibre-gl-terradraw'
import 'maplibre-gl/dist/maplibre-gl.css'
import '@watergis/maplibre-gl-terradraw/dist/maplibre-gl-terradraw.css'
import type { ParcelGeometry } from '~/types/parcel'

const props = defineProps<{
  geometry: ParcelGeometry | null
  maptilerKey: string
}>()

const emit = defineEmits<{
  change: [value: { geometry: ParcelGeometry | null; multiple: boolean }]
}>()

const container = ref<HTMLElement | null>(null)
const mapError = ref('')
let map: MapLibreMap | null = null
let draw: MaplibreTerradrawControl | null = null

onMounted(() => {
  if (!container.value || !props.maptilerKey) return

  map = new MapLibreMap({
    container: container.value,
    style: {
      version: 8,
      sources: {
        satellite: {
          type: 'raster',
          url: `https://api.maptiler.com/tiles/satellite-v2/tiles.json?key=${encodeURIComponent(props.maptilerKey)}`,
          tileSize: 512,
          attribution: '<a href="https://www.maptiler.com/copyright/" target="_blank" rel="noopener">&copy; MapTiler</a> <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">&copy; OpenStreetMap contributors</a>'
        }
      },
      layers: [{ id: 'satellite', type: 'raster', source: 'satellite' }]
    },
    center: [0, 18],
    zoom: 2,
    attributionControl: true
  })
  map.addControl(new NavigationControl(), 'top-right')

  draw = new MaplibreTerradrawControl({
    modes: ['polygon', 'select', 'delete-selection', 'delete'],
    open: true
  })
  map.addControl(draw, 'top-left')

  map.on('error', (event) => {
    const status = (event.error as Error & { status?: number }).status
    mapError.value = status
      ? `Map tiles could not be loaded (HTTP ${status}). Check that this page host is allowed for the MapTiler key.`
      : 'Map tiles could not be loaded. Check the browser console for the MapTiler request error.'
  })

  map.once('load', () => {
    const terraDraw = draw?.getTerraDrawInstance()
    if (!terraDraw) return

    terraDraw.setModeStyles('polygon', {
      fillColor: '#f4c542',
      fillOpacity: 0.2,
      outlineColor: '#ff3b30',
      outlineOpacity: 1,
      outlineWidth: 4,
      coordinatePointColor: '#ffffff',
      coordinatePointWidth: 8,
      coordinatePointOutlineColor: '#173d2a',
      coordinatePointOutlineWidth: 2
    })
    terraDraw.setModeStyles('select', {
      selectedPolygonColor: '#f4c542',
      selectedPolygonFillOpacity: 0.2,
      selectedPolygonOutlineColor: '#ff3b30',
      selectedPolygonOutlineOpacity: 1,
      selectedPolygonOutlineWidth: 4,
      selectedPointColor: '#ffffff',
      selectedPointWidth: 9,
      selectedPointOutlineColor: '#173d2a',
      selectedPointOutlineWidth: 2
    })

    const syncGeometry = () => {
      const polygons = terraDraw.getSnapshot().filter((feature): feature is Feature<Polygon> => feature.geometry.type === 'Polygon')
      if (polygons.length > 1) {
        emit('change', { geometry: null, multiple: true })
        return
      }
      emit('change', { geometry: polygons[0]?.geometry ?? null, multiple: false })
    }

    terraDraw.on('change', syncGeometry)

    if (props.geometry) {
      terraDraw.addFeatures([{
        type: 'Feature',
        id: 'parcel-boundary',
        properties: {},
        geometry: props.geometry
      }])

      const positions = props.geometry.coordinates.flat()
      const longitudes = positions.map(([longitude]) => longitude)
      const latitudes = positions.map(([, latitude]) => latitude)
      if (positions.length) {
        map?.fitBounds([
          [Math.min(...longitudes), Math.min(...latitudes)],
          [Math.max(...longitudes), Math.max(...latitudes)]
        ], { padding: 72, maxZoom: 16, duration: 0 })
      }
    }

    syncGeometry()
  })
})

onBeforeUnmount(() => {
  map?.remove()
  map = null
  draw = null
})

</script>

<template>
  <div class="map-shell">
    <div v-if="!maptilerKey" class="map-placeholder">
      <strong>Satellite map needs a MapTiler key</strong>
      <span>Set NUXT_PUBLIC_MAPTILER_KEY in Mapper-Nuxt/.env.</span>
    </div>
    <div ref="container" class="map-canvas" aria-label="Parcel boundary map" />
    <a
      v-if="maptilerKey"
      class="maptiler-logo"
      href="https://www.maptiler.com/"
      target="_blank"
      rel="noopener"
      aria-label="MapTiler"
    >
      <img src="https://api.maptiler.com/resources/logo.svg" alt="MapTiler">
    </a>
    <p v-if="mapError" class="map-error" role="status">{{ mapError }}</p>
  </div>
</template>

<style scoped>
.map-shell { position: relative; height: 100%; min-height: 32rem; overflow: hidden; border-radius: 1rem; background: #dce5dc; }
.map-canvas { position: absolute; inset: 0; }
.map-placeholder { position: absolute; z-index: 2; top: 1rem; left: 1rem; display: grid; gap: .35rem; max-width: 20rem; padding: .9rem 1rem; border-radius: .65rem; background: #fff; color: #26372d; box-shadow: 0 .3rem 1.2rem #10231920; font: .85rem/1.4 Inter, ui-sans-serif, system-ui, sans-serif; }
.map-placeholder span { color: #68776d; }
.maptiler-logo { position: absolute; z-index: 2; bottom: 2.5rem; left: .6rem; width: 5.6rem; padding: .3rem .45rem; border-radius: .25rem; background: #fff; }
.maptiler-logo img { display: block; width: 100%; height: auto; }
.map-error { position: absolute; z-index: 3; top: 1rem; right: 1rem; max-width: 21rem; padding: .7rem .9rem; border-radius: .55rem; background: #fff; color: #9a2d2d; font: .85rem/1.4 Inter, ui-sans-serif, system-ui, sans-serif; }
:deep(.maplibregl-ctrl-group) { overflow: hidden; border-radius: .55rem; box-shadow: 0 .2rem 1rem #10231926; }
</style>
