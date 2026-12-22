export interface MapperUser {
  id: number
  name: string
  email: string
}

interface CsrfResponse {
  token: string
}

export function useMapperAuth() {
  const config = useRuntimeConfig()
  const apiBase = String(config.public.apiBase).replace(/\/$/, '')
  const user = useState<MapperUser | null>('mapper-user', () => null)
  const csrfToken = useState<string | null>('mapper-csrf-token', () => null)

  async function getCsrfToken() {
    if (csrfToken.value) return csrfToken.value

    const response = await $fetch<CsrfResponse>(`${apiBase}/csrf-token`, {
      credentials: 'include',
      headers: { Accept: 'application/json' }
    })
    csrfToken.value = response.token
    return response.token
  }

  async function post<T>(path: string, body: object) {
    const token = await getCsrfToken()
    return await $fetch<T>(`${apiBase}${path}`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'X-CSRF-TOKEN': token
      },
      body
    })
  }

  async function loadUser() {
    try {
      user.value = await $fetch<MapperUser>(`${apiBase}/me`, {
        credentials: 'include',
        headers: { Accept: 'application/json' }
      })
    } catch {
      user.value = null
    }
    return user.value
  }

  async function register(input: { name: string; email: string; password: string; password_confirmation: string }) {
    user.value = await post<MapperUser>('/register', input)
    csrfToken.value = null
    return user.value
  }

  async function login(input: { email: string; password: string; remember: boolean }) {
    user.value = await post<MapperUser>('/login', input)
    csrfToken.value = null
    return user.value
  }

  async function logout() {
    await post<void>('/logout', {})
    user.value = null
    csrfToken.value = null
  }

  return { user, loadUser, register, login, logout }
}
