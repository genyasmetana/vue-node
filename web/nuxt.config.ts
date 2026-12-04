export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',
  devtools: { enabled: true },
  modules: ['@nuxt/ui', '@pinia/nuxt'],
  css: ['~/assets/css/main.css'],
  devServer: { port: 3100 },
  nitro: {
    devProxy: {
      '/socket.io': { target: `${process.env.NUXT_API_BASE_URL ?? 'http://localhost:4000'}/socket.io`, ws: true },
    },
  },
  runtimeConfig: {
    apiBaseUrl: 'http://localhost:4000',
  },
});
