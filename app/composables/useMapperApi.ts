interface CsrfResponse {
  token: string
}

type WriteMethod = 'POST' | 'PUT' | 'DELETE'

export function useMapperApi() {
  const config = useRuntimeConfig()
  const apiBase = String(config.public.apiBase).replace(/\/$/, '')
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

  function get<T>(path: string) {
    return $fetch<T>(`${apiBase}${path}`, {
      credentials: 'include',
      headers: { Accept: 'application/json' }
    })
  }

  async function write<T>(method: WriteMethod, path: string, body?: unknown) {
    const token = await getCsrfToken()
    return await $fetch<T>(`${apiBase}${path}`, {
      method,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'X-CSRF-TOKEN': token
      },
      ...(body === undefined ? {} : { body })
    })
  }

  return {
    get,
    post: <T>(path: string, body: unknown) => write<T>('POST', path, body),
    put: <T>(path: string, body: unknown) => write<T>('PUT', path, body),
    remove: <T>(path: string) => write<T>('DELETE', path),
    clearCsrfToken: () => { csrfToken.value = null }
  }
}
