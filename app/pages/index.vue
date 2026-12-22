<script setup lang="ts">
import area from '@turf/area'
import type { Parcel, ParcelGeometry } from '~/types/parcel'

const { user, loadUser, logout } = useMapperAuth()
const { parcels, load, create, update, remove } = useMapperParcels()
const config = useRuntimeConfig()
const maptilerKey = String(config.public.maptilerKey || '')
const loading = ref(true)
const saving = ref(false)
const deleting = ref(false)
const name = ref('')
const geometry = ref<ParcelGeometry | null>(null)
const selectedId = ref<number | null>(null)
const draftVersion = ref(0)
const multiplePolygons = ref(false)
const message = ref('')
const error = ref('')
const editingParcel = computed(() => parcels.value.find(parcel => parcel.id === selectedId.value) ?? null)
const mapKey = computed(() => selectedId.value === null ? `new-${draftVersion.value}` : `parcel-${selectedId.value}`)
const mapGeometry = computed(() => editingParcel.value?.geometry ?? null)
const areaEstimate = computed(() => geometry.value ? areaInSquareMeters(geometry.value) : null)

function areaInSquareMeters(value: ParcelGeometry) {
  return area(value)
}

function formatArea(value: number | string) {
  return new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(Number(value))
}

function errorMessage(failure: unknown, fallback: string) {
  const data = (failure as { data?: { message?: string; errors?: Record<string, string | string[]> } })?.data
  const first = Object.values(data?.errors ?? {})[0]
  if (typeof first === 'string') return first
  if (Array.isArray(first)) return first[0] ?? fallback
  return data?.message ?? fallback
}

onMounted(async () => {
  await loadUser()
  if (user.value) {
    try {
      await load()
    } catch (failure) {
      error.value = errorMessage(failure, 'Could not load your parcels.')
    }
  }
  loading.value = false
})

function newParcel() {
  selectedId.value = null
  name.value = ''
  geometry.value = null
  multiplePolygons.value = false
  draftVersion.value++
  message.value = ''
  error.value = ''
}

function selectParcel(parcel: Parcel) {
  selectedId.value = parcel.id
  name.value = parcel.name
  geometry.value = parcel.geometry
  multiplePolygons.value = false
  message.value = ''
  error.value = ''
}

function updateDraft(value: { geometry: ParcelGeometry | null; multiple: boolean }) {
  geometry.value = value.geometry
  multiplePolygons.value = value.multiple
}

async function saveParcel() {
  if (!name.value.trim() || !geometry.value || multiplePolygons.value) {
    error.value = multiplePolygons.value ? 'Keep one boundary in the editor.' : 'Enter a name and draw one parcel boundary.'
    return
  }

  saving.value = true
  error.value = ''
  message.value = ''
  try {
    const input = { name: name.value.trim(), geometry: geometry.value }
    const parcel = selectedId.value === null
      ? await create(input)
      : await update(selectedId.value, input)
    await load()
    selectParcel(parcel)
    message.value = 'Parcel saved. The saved area is calculated by the server.'
  } catch (failure) {
    error.value = errorMessage(failure, 'Could not save this parcel.')
  } finally {
    saving.value = false
  }
}

async function deleteParcel() {
  if (selectedId.value === null || !window.confirm(`Delete "${name.value}"? This cannot be undone.`)) return

  deleting.value = true
  error.value = ''
  message.value = ''
  try {
    await remove(selectedId.value)
    await load()
    newParcel()
    message.value = 'Parcel deleted.'
  } catch (failure) {
    error.value = errorMessage(failure, 'Could not delete this parcel.')
  } finally {
    deleting.value = false
  }
}

async function signOut() {
  error.value = ''
  try {
    await logout()
    parcels.value = []
    newParcel()
  } catch (failure) {
    error.value = errorMessage(failure, 'Could not sign out.')
  }
}
</script>

<template>
  <main class="app-shell">
    <header class="topbar">
      <NuxtLink class="brand" to="/" aria-label="Mapper home"><span class="brand-mark">M</span> Mapper</NuxtLink>
      <div v-if="user" class="account">
        <span class="account-name">{{ user.name }}</span>
        <button class="quiet-button" type="button" @click="signOut">Sign out</button>
      </div>
    </header>

    <div v-if="loading" class="loading-state">Loading your workspace...</div>
    <section v-else-if="!user" class="guest-card">
      <p class="eyebrow">PRIVATE LAND MAPPING</p>
      <h1>Map the land you care for.</h1>
      <p>Draw parcel boundaries, review an area estimate, and keep your saved parcels together.</p>
      <div class="guest-actions">
        <NuxtLink class="primary-button" to="/login">Sign in</NuxtLink>
        <NuxtLink class="secondary-button" to="/register">Create account</NuxtLink>
      </div>
    </section>

    <section v-else class="workspace">
      <aside class="sidebar">
        <div class="sidebar-heading">
          <div>
            <p class="eyebrow">YOUR LAND</p>
            <h1>Parcels</h1>
          </div>
          <button class="new-button" type="button" @click="newParcel">+ New</button>
        </div>

        <div v-if="parcels.length" class="parcel-list" aria-label="Saved parcels">
          <button
            v-for="parcel in parcels"
            :key="parcel.id"
            class="parcel-row"
            :class="{ selected: selectedId === parcel.id }"
            type="button"
            @click="selectParcel(parcel)"
          >
            <span class="parcel-icon" aria-hidden="true">+</span>
            <span class="parcel-copy"><strong>{{ parcel.name }}</strong><small>{{ formatArea(parcel.area_m2) }} square metres estimated</small></span>
            <span class="row-chevron" aria-hidden="true">&gt;</span>
          </button>
        </div>
        <p v-else class="empty-list">No parcels saved yet. Start by drawing one.</p>

        <div class="editor">
          <div class="editor-heading">
            <div>
              <p class="eyebrow">{{ selectedId === null ? 'NEW PARCEL' : 'EDIT PARCEL' }}</p>
              <h2>{{ selectedId === null ? 'Boundary details' : 'Update boundary' }}</h2>
            </div>
          </div>
          <label for="parcel-name">Parcel name</label>
          <input id="parcel-name" v-model="name" maxlength="255" placeholder="e.g. North field">
          <div class="estimate-card">
            <span>Live area estimate</span>
            <strong>{{ areaEstimate === null ? "Draw a boundary" : `${formatArea(areaEstimate)} square metres` }}</strong>
            <small>Saved area is calculated by the server. Map boundaries are estimates, not survey measurements.</small>
          </div>
          <p v-if="multiplePolygons" class="notice" role="status">Keep one polygon in a parcel. Delete the extra shape before saving.</p>
          <p v-if="error" class="error" role="alert">{{ error }}</p>
          <p v-if="message" class="success" role="status">{{ message }}</p>
          <div class="form-actions">
            <button class="primary-button" type="button" :disabled="saving || deleting" @click="saveParcel">
              {{ saving ? "Saving..." : selectedId === null ? "Save parcel" : "Save changes" }}
            </button>
            <button v-if="selectedId !== null" class="delete-button" type="button" :disabled="saving || deleting" @click="deleteParcel">
              {{ deleting ? "Deleting..." : "Delete" }}
            </button>
          </div>
        </div>
      </aside>

      <section class="map-panel" aria-label="Parcel boundary editor">
        <div class="map-heading">
          <div><p class="eyebrow">BOUNDARY EDITOR</p><h2>{{ selectedId === null ? 'Draw your parcel' : name || 'Selected parcel' }}</h2></div>
          <p>Use the polygon tool to draw; select a boundary to edit its points.</p>
        </div>
        <ClientOnly>
          <ParcelMap
            :key="mapKey"
            :geometry="mapGeometry"
            :maptiler-key="maptilerKey"
            @change="updateDraft"
          />
          <template #fallback><div class="map-loading">Opening map...</div></template>
        </ClientOnly>
      </section>
    </section>
  </main>
</template>

<style scoped>
.app-shell { min-height: 100vh; background: #f4f6f2; color: #17231d; font-family: Inter, ui-sans-serif, system-ui, sans-serif; }
.topbar { height: 4.4rem; display: flex; align-items: center; justify-content: space-between; padding: 0 clamp(1rem, 3vw, 2.5rem); border-bottom: 1px solid #dce4dc; background: #fff; }
.brand { display: inline-flex; align-items: center; gap: .65rem; color: #1d3325; font-size: 1.2rem; font-weight: 750; letter-spacing: -.03em; text-decoration: none; }
.brand-mark { display: grid; place-items: center; width: 2rem; height: 2rem; border-radius: .55rem; background: #285c40; color: white; font-size: 1rem; }
.account { display: flex; align-items: center; gap: 1rem; }
.account-name { color: #536158; font-size: .9rem; }
.quiet-button { border: 0; background: transparent; color: #315c41; font: inherit; font-size: .9rem; font-weight: 650; cursor: pointer; }
.workspace { display: grid; grid-template-columns: minmax(19rem, 23rem) minmax(0, 1fr); gap: 1rem; max-width: 1600px; height: calc(100vh - 4.4rem); min-height: 38rem; margin: 0 auto; padding: 1rem; }
.sidebar { display: flex; flex-direction: column; gap: 1rem; min-height: 0; padding: 1.1rem; overflow-y: auto; border: 1px solid #dce4dc; border-radius: 1rem; background: #fff; }
.sidebar-heading { display: flex; align-items: center; justify-content: space-between; }
.eyebrow { margin: 0 0 .35rem; color: #52745c; font-size: .68rem; font-weight: 750; letter-spacing: .14em; }
h1, h2, p { margin-top: 0; }
h1 { margin-bottom: 0; font-size: 1.45rem; letter-spacing: -.035em; }
h2 { margin-bottom: 0; font-size: 1.05rem; letter-spacing: -.02em; }
.new-button { min-height: 2.3rem; padding: 0 .85rem; border: 1px solid #c8d8ca; border-radius: .5rem; background: #eef5ef; color: #285c40; font: inherit; font-size: .85rem; font-weight: 700; cursor: pointer; }
.parcel-list { display: grid; gap: .35rem; }
.parcel-row { display: flex; align-items: center; gap: .7rem; width: 100%; padding: .7rem .6rem; border: 1px solid transparent; border-radius: .6rem; background: transparent; color: #203128; text-align: left; cursor: pointer; }
.parcel-row:hover { background: #f5f8f5; }
.parcel-row.selected { border-color: #c8dccd; background: #edf5ef; }
.parcel-icon { display: grid; place-items: center; width: 2rem; height: 2rem; border-radius: .5rem; background: #e7efe8; color: #315f42; font-size: 1.2rem; }
.parcel-copy { display: grid; flex: 1; gap: .2rem; min-width: 0; }
.parcel-copy strong { overflow: hidden; font-size: .87rem; text-overflow: ellipsis; white-space: nowrap; }
.parcel-copy small { color: #718077; font-size: .73rem; }
.empty-list { margin: .2rem 0; padding: .8rem; border-radius: .6rem; background: #f6f8f6; color: #738077; font-size: .82rem; line-height: 1.5; }
.editor { display: grid; gap: .55rem; margin-top: auto; padding-top: 1rem; border-top: 1px solid #e6ece6; }
.editor-heading { margin-bottom: .2rem; }
.editor label { color: #3b4940; font-size: .8rem; font-weight: 650; }
.editor input { width: 100%; height: 2.7rem; padding: 0 .75rem; border: 1px solid #cbd6cd; border-radius: .5rem; font: inherit; font-size: .9rem; }
.estimate-card { display: grid; gap: .25rem; margin-top: .35rem; padding: .75rem; border: 1px solid #e1e9e1; border-radius: .6rem; background: #f8faf8; }
.estimate-card span, .estimate-card small { color: #718077; font-size: .7rem; }
.estimate-card strong { color: #285c40; font-size: 1.1rem; }
.estimate-card small { line-height: 1.45; }
.form-actions { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .2rem; }
.primary-button, .secondary-button, .delete-button { display: inline-flex; align-items: center; justify-content: center; min-height: 2.65rem; padding: 0 .9rem; border: 1px solid #285c40; border-radius: .5rem; background: #285c40; color: #fff; font: inherit; font-size: .84rem; font-weight: 700; text-decoration: none; cursor: pointer; }
.primary-button:disabled, .delete-button:disabled { opacity: .6; cursor: wait; }
.secondary-button { border-color: #ccd8ce; background: #fff; color: #285c40; }
.delete-button { border-color: #eed1d1; background: #fff; color: #9a3838; }
.notice, .error, .success { margin: .1rem 0; font-size: .8rem; line-height: 1.45; }
.notice { color: #8a5a16; }
.error { color: #a42d2d; }
.success { color: #2d7047; }
.map-panel { display: flex; flex-direction: column; min-width: 0; min-height: 0; gap: .8rem; padding: .9rem; border: 1px solid #dce4dc; border-radius: 1rem; background: #fff; }
.map-heading { display: flex; align-items: end; justify-content: space-between; gap: 1rem; padding: .2rem .2rem 0; }
.map-heading > p { margin: 0; color: #718077; font-size: .78rem; text-align: right; }
.map-panel :deep(.map-shell) { flex: 1; min-height: 0; }
.map-loading { display: grid; flex: 1; place-items: center; min-height: 32rem; border-radius: 1rem; background: #e5ebe5; color: #64736a; }
.loading-state, .guest-card { display: grid; place-content: center; min-height: 70vh; padding: 2rem; text-align: center; }
.guest-card { max-width: 44rem; margin: auto; }
.guest-card h1 { margin: .5rem 0 1rem; font-size: clamp(2.2rem, 7vw, 4.4rem); line-height: 1.04; }
.guest-card > p:not(.eyebrow) { max-width: 32rem; margin: 0 auto; color: #64736a; line-height: 1.65; }
.guest-actions { display: flex; justify-content: center; flex-wrap: wrap; gap: .7rem; margin-top: 1.5rem; }
@media (max-width: 850px) { .workspace { grid-template-columns: 1fr; height: auto; min-height: 0; } .sidebar { max-height: none; } .map-panel { min-height: 34rem; } .map-panel :deep(.map-shell) { min-height: 32rem; } .editor { margin-top: 0; } }
@media (max-width: 520px) { .workspace { padding: .6rem; gap: .6rem; } .sidebar, .map-panel { padding: .8rem; border-radius: .75rem; } .map-heading { display: block; } .map-heading > p { margin-top: .35rem; text-align: left; } .account-name { display: none; } }
</style>
