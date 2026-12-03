export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',
  devtools: { enabled: true },
  modules: ['@nuxt/ui', '@pinia/nuxt'],
  css: ['~/assets/css/main.css'],
  devServer: { port: 3100 },
  runtimeConfig: {
    apiBaseUrl: 'http://localhost:4000',
  },
});
