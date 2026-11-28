/** Server counterpart of `v-reveal`: renders nothing extra, so SSR content stays visible. */
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive('reveal', { getSSRProps: () => ({}) });
});
