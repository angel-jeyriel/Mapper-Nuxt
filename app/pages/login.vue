<script setup lang="ts">
const { login } = useMapperAuth()
const email = ref('')
const password = ref('')
const remember = ref(true)
const pending = ref(false)
const error = ref('')

function messageFor(failure: unknown) {
  const data = (failure as { data?: { message?: string; errors?: Record<string, string | string[]> } })?.data
  const first = Object.values(data?.errors ?? {})[0]
  if (typeof first === 'string') return first
  if (Array.isArray(first)) return first[0] ?? 'Please check your details.'
  return data?.message ?? 'Sign in failed. Please check your details and try again.'
}

async function submit() {
  pending.value = true
  error.value = ''
  try {
    await login({ email: email.value, password: password.value, remember: remember.value })
    await navigateTo('/')
  } catch (failure) {
    error.value = messageFor(failure)
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <main class="shell">
    <section class="card">
      <NuxtLink class="back" to="/">← Mapper</NuxtLink>
      <p class="eyebrow">WELCOME BACK</p>
      <h1>Sign in</h1>
      <p class="muted">Access your private parcel workspace.</p>
      <form @submit.prevent="submit">
        <label for="email">Email</label>
        <input id="email" v-model.trim="email" type="email" autocomplete="email" required>
        <label for="password">Password</label>
        <input id="password" v-model="password" type="password" autocomplete="current-password" required>
        <label class="check"><input v-model="remember" type="checkbox"> Keep me signed in</label>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button class="button" type="submit" :disabled="pending">{{ pending ? 'Signing in…' : 'Sign in' }}</button>
      </form>
      <p class="foot">New to Mapper? <NuxtLink to="/register">Create an account</NuxtLink></p>
    </section>
  </main>
</template>

<style scoped>
.shell { min-height: 100vh; display: grid; place-items: center; padding: 1.5rem; background: #f4f6f2; color: #17231d; font-family: Inter, ui-sans-serif, system-ui, sans-serif; }
.card { width: min(100%, 27rem); padding: clamp(1.5rem, 5vw, 2.5rem); border: 1px solid #dce4dc; border-radius: 1.1rem; background: #fff; box-shadow: 0 1.5rem 4rem #17231d12; }
.back, .foot a { color: #285c40; text-decoration: none; font-weight: 650; }
.eyebrow { margin-top: 2rem; color: #376b4f; font-size: .75rem; font-weight: 700; letter-spacing: .14em; }
h1 { margin: .5rem 0; font-size: 2.25rem; letter-spacing: -.04em; }
.muted, .foot { color: #64736a; line-height: 1.6; }
form { display: grid; gap: .65rem; margin-top: 1.5rem; }
input:not([type=checkbox]) { width: 100%; height: 2.8rem; padding: 0 .8rem; border: 1px solid #cbd6cd; border-radius: .5rem; font: inherit; }
label { margin-top: .45rem; font-size: .9rem; font-weight: 600; }
.check { display: flex; align-items: center; gap: .5rem; color: #526158; font-weight: 400; }
.button { min-height: 2.8rem; margin-top: .6rem; border: 0; border-radius: .55rem; background: #285c40; color: #fff; font: inherit; font-weight: 650; cursor: pointer; }
.button:disabled { opacity: .65; cursor: wait; }
.error { color: #a42d2d; }
.foot { margin-top: 1.25rem; font-size: .9rem; }
</style>
