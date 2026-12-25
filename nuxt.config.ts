// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@nuxt/image', '@nuxt/test-utils/module', '@nuxt/eslint'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  devServer: { host: 'mapper-go.test' },
  vite: {
    optimizeDeps: {
      exclude: ['maplibre-gl']
    }
  },
  runtimeConfig: {
    public: {
      apiBase: 'http://localhost:8000',
      maptilerKey: ''
    }
  }
})
