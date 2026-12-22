<script setup lang="ts">
const { user, loadUser, logout } = useMapperAuth()
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  await loadUser()
  loading.value = false
})

async function signOut() {
  error.value = ''
  try {
    await logout()
  } catch {
    error.value = 'Sign out failed. Please try again.'
  }
}
</script>

<template>
  <main class="shell">
    <section class="card">
      <p class="eyebrow">MAPPER · LAND PARCELS</p>
      <template v-if="loading">
        <h1>Loading your session…</h1>
      </template>
      <template v-else-if="user">
        <h1>Welcome, {{ user.name }}</h1>
        <p class="muted">You’re signed in as {{ user.email }}.</p>
        <p class="muted">Your parcel workspace is ready for the map editor milestone.</p>
        <button class="button secondary" type="button" @click="signOut">Sign out</button>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
      </template>
      <template v-else>
        <h1>Map the land you care for.</h1>
        <p class="muted">Sign in to continue to your private parcel workspace.</p>
        <div class="actions">
          <NuxtLink class="button" to="/login">Sign in</NuxtLink>
          <NuxtLink class="button secondary" to="/register">Create account</NuxtLink>
        </div>
      </template>
    </section>
  </main>
</template>

<style scoped>
.shell { min-height: 100vh; display: grid; place-items: center; padding: 2rem; background: #f4f6f2; color: #17231d; font-family: Inter, ui-sans-serif, system-ui, sans-serif; }
.card { width: min(100%, 34rem); padding: clamp(2rem, 6vw, 3.5rem); border: 1px solid #dce4dc; border-radius: 1.25rem; background: #fff; box-shadow: 0 1.5rem 4rem #17231d12; }
.eyebrow { color: #376b4f; font-size: .75rem; font-weight: 700; letter-spacing: .14em; }
h1 { margin: 1.5rem 0 .75rem; font-size: clamp(2rem, 6vw, 3rem); line-height: 1.08; letter-spacing: -.04em; }
.muted { color: #64736a; line-height: 1.65; }
.actions { display: flex; flex-wrap: wrap; gap: .75rem; margin-top: 1.75rem; }
.button { display: inline-flex; justify-content: center; align-items: center; min-height: 2.8rem; padding: 0 1.1rem; border: 1px solid #285c40; border-radius: .6rem; background: #285c40; color: #fff; font: inherit; font-weight: 650; text-decoration: none; cursor: pointer; }
.button.secondary { border-color: #d4ddd5; background: #fff; color: #285c40; }
.error { margin-top: 1rem; color: #a42d2d; }
</style>
