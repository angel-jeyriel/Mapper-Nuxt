<script setup lang="ts">
const { register } = useMapperAuth()
const name = ref('')
const email = ref('')
const password = ref('')
const passwordConfirmation = ref('')
const pending = ref(false)
const error = ref('')

function messageFor(failure: unknown) {
  const error = failure as {
    data?: { message?: string; error?: string; errors?: Record<string, string | string[]> }
    message?: string
    statusCode?: number
    statusMessage?: string
  }
  const data = error?.data
  const first = Object.values(data?.errors ?? {})[0]
  if (typeof first === 'string') return first
  if (Array.isArray(first)) return first[0] ?? 'Please check your details.'
  if (data?.message) return data.message
  if (data?.error) return data.error
  if (error?.statusCode || error?.statusMessage) {
    return `Registration request failed (${error.statusCode ?? 'HTTP'} ${error.statusMessage ?? ''}). Check the Go backend response/logs.`
  }
  return error?.message ?? 'Account creation failed. Please check your details and try again.'
}

async function submit() {
  pending.value = true
  error.value = ''
  try {
    await register({
      name: name.value,
      email: email.value,
      password: password.value,
      password_confirmation: passwordConfirmation.value
    })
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
      <p class="eyebrow">GET STARTED</p>
      <h1>Create account</h1>
      <p class="muted">Your parcels will be private to your account.</p>
      <form @submit.prevent="submit">
        <label for="name">Name</label>
        <input id="name" v-model.trim="name" autocomplete="name" maxlength="255" required>
        <label for="email">Email</label>
        <input id="email" v-model.trim="email" type="email" autocomplete="email" required>
        <label for="password">Password</label>
        <input id="password" v-model="password" type="password" autocomplete="new-password" minlength="8" required>
        <label for="password-confirmation">Confirm password</label>
        <input id="password-confirmation" v-model="passwordConfirmation" type="password" autocomplete="new-password" minlength="8" required>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button class="button" type="submit" :disabled="pending">{{ pending ? 'Creating account…' : 'Create account' }}</button>
      </form>
      <p class="foot">Already have an account? <NuxtLink to="/login">Sign in</NuxtLink></p>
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
input { width: 100%; height: 2.8rem; padding: 0 .8rem; border: 1px solid #cbd6cd; border-radius: .5rem; font: inherit; }
label { margin-top: .45rem; font-size: .9rem; font-weight: 600; }
.button { min-height: 2.8rem; margin-top: .6rem; border: 0; border-radius: .55rem; background: #285c40; color: #fff; font: inherit; font-weight: 650; cursor: pointer; }
.button:disabled { opacity: .65; cursor: wait; }
.error { color: #a42d2d; }
.foot { margin-top: 1.25rem; font-size: .9rem; }
</style>
