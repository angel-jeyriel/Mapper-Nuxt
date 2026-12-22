export interface MapperUser {
  id: number
  name: string
  email: string
}

export function useMapperAuth() {
  const api = useMapperApi()
  const user = useState<MapperUser | null>('mapper-user', () => null)

  async function loadUser() {
    try {
      user.value = await api.get<MapperUser>('/me')
    } catch {
      user.value = null
    }
    return user.value
  }

  async function register(input: { name: string; email: string; password: string; password_confirmation: string }) {
    user.value = await api.post<MapperUser>('/register', input)
    api.clearCsrfToken()
    return user.value
  }

  async function login(input: { email: string; password: string; remember: boolean }) {
    user.value = await api.post<MapperUser>('/login', input)
    api.clearCsrfToken()
    return user.value
  }

  async function logout() {
    await api.post<void>('/logout', {})
    user.value = null
    api.clearCsrfToken()
  }

  return { user, loadUser, register, login, logout }
}
