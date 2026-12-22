import type { Polygon } from 'geojson'

export type ParcelGeometry = Polygon

export interface Parcel {
  id: number
  name: string
  geometry: ParcelGeometry
  area_m2: number | string
  created_at: string
  updated_at: string
}
