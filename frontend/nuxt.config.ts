import tailwindcss from '@tailwindcss/vite';

const isProd = process.env.NODE_ENV === 'production';
const apiTarget = process.env.NUXT_API_PROXY_TARGET ?? 'http://localhost:3001';

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',
  devtools: { enabled: true },

  modules: ['@nuxt/icon', '@pinia/nuxt', '@vueuse/nuxt'],

  css: ['@fontsource-variable/inter', '~/assets/css/main.css'],

  // components/sections/SectionHero.vue → <SectionHero> (not <SectionsSectionHero>)
  components: [{ path: '~/components/sections', pathPrefix: false }, '~/components'],

  vite: { plugins: [tailwindcss()] },

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    },
  },

  runtimeConfig: {
    // Server-side calls go straight to the API (no proxy hop).
    apiBase: `${apiTarget}/api`,
    revalidateSecret: '',
    public: {
      apiBase: '/api',
      siteUrl: 'http://localhost:3002',
      turnstileSiteKey: '',
      umamiId: '',
      umamiHost: '',
    },
  },

  routeRules: {
    // Browser → /api is the backend, on the same domain (cookies stay first-party). Nuxt proxies it
    // locally, and in production when NUXT_API_PROXY_TARGET is set at build time (backend on Render).
    // Without it, production expects /api/* to be routed in front of Nuxt (Cloudflare Containers).
    ...((!isProd || process.env.NUXT_API_PROXY_TARGET) && { '/api/**': { proxy: `${apiTarget}/api/**` } }),
    '/admin/**': { ssr: false, headers: { 'x-robots-tag': 'noindex, nofollow' } },
    // Edge cache in production, cleared by the backend on publish (server/routes/_revalidate.post.ts).
    ...(isProd && {
      '/': { swr: 3600 },
      '/projects/**': { swr: 3600 },
      '/contact': { swr: 3600 },
    }),
  },

  icon: {
    serverBundle: { collections: ['lucide', 'logos', 'simple-icons'] },
    // Default is /api/_nuxt_icon, but /api belongs to the NestJS backend.
    localApiEndpoint: '/_nuxt_icon',
  },

  experimental: {
    viewTransition: true,
  },

  typescript: { strict: true },
});
