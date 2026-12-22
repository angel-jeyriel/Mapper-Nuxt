import type { Parcel, ParcelGeometry } from '~/types/parcel'

export function useMapperParcels() {
  const api = useMapperApi()
  const parcels = useState<Parcel[]>('mapper-parcels', () => [])

  async function load() {
    parcels.value = await api.get<Parcel[]>('/parcels')
    return parcels.value
  }

  function create(input: { name: string; geometry: ParcelGeometry }) {
    return api.post<Parcel>('/parcels', input)
  }

  function update(id: number, input: { name: string; geometry: ParcelGeometry }) {
    return api.put<Parcel>(`/parcels/${id}`, input)
  }

  function remove(id: number) {
    return api.remove<void>(`/parcels/${id}`)
  }

  return { parcels, load, create, update, remove }
}
