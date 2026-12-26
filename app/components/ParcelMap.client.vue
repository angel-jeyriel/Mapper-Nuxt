<script setup lang="ts">
import { Map as MapLibreMap, NavigationControl, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl'
import mapLibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import type { Feature, Polygon } from 'geojson'
import { MaplibreTerradrawControl } from '@watergis/maplibre-gl-terradraw'
import 'maplibre-gl/dist/maplibre-gl.css'
import '@watergis/maplibre-gl-terradraw/dist/maplibre-gl-terradraw.css'
import type { ParcelGeometry } from '~/types/parcel'

const props = defineProps<{
  geometry: ParcelGeometry | null
  maptilerKey: string
  manualEditing: boolean
}>()

const emit = defineEmits<{
  change: [value: { geometry: ParcelGeometry | null; multiple: boolean }]
}>()

const container = ref<HTMLElement | null>(null)
let map: MapLibreMap | null = null
let draw: MaplibreTerradrawControl | null = null

onMounted(() => {
  if (!container.value || !props.maptilerKey) return
  setWorkerUrl(mapLibreWorkerUrl)

  map = new MapLibreMap({
    container: container.value,
    style: `https://api.maptiler.com/maps/hybrid/style.json?key=${encodeURIComponent(props.maptilerKey)}`,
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
  if (!props.manualEditing) draw.deactivate()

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

    map?.addSource('mapper-boundary-display', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: props.geometry ? [{ type: 'Feature', id: 'parcel-boundary', properties: {}, geometry: props.geometry }] : [] }
    })
    map?.addLayer({
      id: 'mapper-boundary-fill',
      type: 'fill',
      source: 'mapper-boundary-display',
      paint: { 'fill-color': '#f4c542', 'fill-opacity': 0.2 }
    })
    map?.addLayer({
      id: 'mapper-boundary-outline',
      type: 'line',
      source: 'mapper-boundary-display',
      paint: { 'line-color': '#ff3b30', 'line-width': 4 }
    })

    const syncGeometry = () => {
      const polygons = terraDraw.getSnapshot().filter((feature): feature is Feature<Polygon> => feature.geometry.type === 'Polygon')
      const displaySource = map?.getSource('mapper-boundary-display') as GeoJSONSource | undefined
      displaySource?.setData({ type: 'FeatureCollection', features: polygons })
      if (polygons.length > 1) {
        emit('change', { geometry: null, multiple: true })
        return
      }
      emit('change', { geometry: polygons[0]?.geometry ?? null, multiple: false })
    }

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

    terraDraw.on('change', syncGeometry)
  })
})

watch(() => props.manualEditing, (enabled) => {
  if (!draw) return
  if (enabled) draw.activate()
  else draw.deactivate()
})

onBeforeUnmount(() => {
  map?.remove()
  map = null
  draw = null
})

</script>

<template>
  <div class="map-shell">
    <details class="map-instructions">
      <summary>How to draw a parcel</summary>
      <div class="map-instructions-copy">
        <span>Choose the polygon tool, click each corner, then double-click the last point to finish.</span>
        <span>Choose select to move the boundary or drag its white corner handles.</span>
      </div>
    </details>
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
  </div>
</template>

<style scoped>
.map-shell { position: relative; height: 100%; min-height: 32rem; overflow: hidden; border-radius: 1rem; background: #dce5dc; }
.map-canvas { position: absolute; inset: 0; }
.map-instructions { position: absolute; z-index: 2; left: max(.65rem, calc(100% - 15.65rem)); bottom: .65rem; width: fit-content; max-width: calc(100% - 1.3rem); border: 1px solid #dce4dc; border-radius: .5rem; background: #fff; color: #35483b; box-shadow: 0 .2rem .8rem #10231920; font: .64rem/1.4 Inter, ui-sans-serif, system-ui, sans-serif; }
.map-instructions summary { padding: .45rem .6rem; color: #285c40; font-weight: 700; cursor: pointer; }
.map-instructions-copy { display: grid; gap: .2rem; padding: 0 .6rem .5rem; color: #5f6d63; }
.map-placeholder { position: absolute; z-index: 2; top: 1rem; left: 1rem; display: grid; gap: .35rem; max-width: 20rem; padding: .9rem 1rem; border-radius: .65rem; background: #fff; color: #26372d; box-shadow: 0 .3rem 1.2rem #10231920; font: .85rem/1.4 Inter, ui-sans-serif, system-ui, sans-serif; }
.map-placeholder span { color: #68776d; }
.maptiler-logo { position: absolute; z-index: 2; bottom: 2.5rem; left: .6rem; width: 5.6rem; padding: .3rem .45rem; border-radius: .25rem; background: #fff; }
.maptiler-logo img { display: block; width: 100%; height: auto; }
:deep(.maplibregl-ctrl-group) { overflow: hidden; border-radius: .55rem; box-shadow: 0 .2rem 1rem #10231926; }
</style>
