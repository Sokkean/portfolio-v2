/** Server counterpart of `v-magnetic`: renders nothing extra. */
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive('magnetic', { getSSRProps: () => ({}) });
});
