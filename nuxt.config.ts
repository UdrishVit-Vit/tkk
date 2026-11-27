// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  content: process.env.TKK_POSTGRES === '1'
    ? { database: { type: 'postgresql', url: 'postgresql:///tkk?host=/var/run/postgresql' } }
    : {},
  hooks: {
    'build:manifest'(manifest) {
      // Keep current-page preloads; do not download unused async JS/CSS speculatively.
      for (const chunk of Object.values(manifest)) {
        if (chunk.resourceType === 'script' || chunk.resourceType === 'style') chunk.prefetch = false
      }
    }
  },
  compatibilityDate: '2025-07-15',
  sourcemap: { server: false, client: false },
  // Vite already removes unused SSR code; avoid a second pass over large reference datasets.
  nitro: { rollupConfig: { treeshake: false } },
  devtools: { enabled: true },
  // The Lore pilot serves declared local faces. Legacy pages keep their own font stylesheet.
  ui: { fonts: false },
  modules: [
    '@nuxt/content',
    '@nuxt/ui',
    '@nuxt/image',
    '@pinia/nuxt'
  ],
  css: ['~/assets/css/main.css'],
  vite: {
    optimizeDeps: {
      include: []
    }
  }
})
