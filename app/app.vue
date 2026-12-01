<script setup>
import { FRACTAL_WEAVE_THEMES, fractalWeaveStyle, isFractalWeaveRoute } from '~/data/fractalWeave.js'
const route = useRoute()
const { theme } = useKnotTheme()
const pilot = computed(() => isFractalWeaveRoute(route.path))

const hubRoute = computed(() => {
  if (route.path === '/' || route.path === '/dnd5e' || route.path === '/dnd55e' || route.path === '/pf2e' || /^\/lore(?:\/|$)/.test(route.path)) return true
  return /^\/dnd(?:5e|55e)\/classes(?:\/[^/]+)?\/?$/.test(route.path)
})
const embeddedThemeRoute = computed(() => (
  /^\/dnd5e\/races(?:\/|$)/.test(route.path)
  || /^\/dnd55e\/species(?:\/|$)/.test(route.path)
))
const designLab = computed(() => route.name === 'design-lab')
const showSiteSidebar = computed(() => !hubRoute.value && !embeddedThemeRoute.value && !designLab.value)
const referenceSystem = computed(() => ({ '/dnd55e/spells': '2024', '/dnd5e/screens': '5e' })[route.path.replace(/\/$/, '')])
const pilotReference = computed(() => Boolean(referenceSystem.value))
const referenceHub = computed(() => referenceSystem.value === '5e' ? '/dnd5e' : '/dnd55e')
const referenceSearch = ref(null)
function openReferenceSearch() { referenceSearch.value?.show() }

const legacyFonts = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Hanken+Grotesk:wght@300;400;500;600&family=Inter:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700&display=swap'
useHead(() => {
  const palette = FRACTAL_WEAVE_THEMES[theme.value]
  return {
    htmlAttrs: {
      'data-theme': theme.value,
      'data-design': pilot.value ? 'fractal-weave' : undefined,
      style: fractalWeaveStyle(palette),
    },
    link: pilot.value ? [] : [{ rel: 'stylesheet', href: legacyFonts }],
    meta: [{ name: 'theme-color', content: palette.canvas }],
  }
})
</script>

<template>
  <UApp>
    <NuxtRouteAnnouncer />
    <NuxtLoadingIndicator color="var(--theme-accent)" :height="2" />
    <div class="site-page-frame" :class="{ 'with-sidebar': showSiteSidebar, 'pilot-reference-frame': pilotReference }">
      <NuxtPage />
    </div>
    <SiteSidebar v-if="showSiteSidebar" :design-pilot="pilotReference" :hub-path="referenceHub" :class="{ 'site-sidebar-desktop-only': pilotReference }" :key="`site-sidebar:${route.path}`" @search="openReferenceSearch" />
    <UiMobileNav v-if="pilotReference" panels-in-hub inline-search :hub-path="referenceHub" @select="openReferenceSearch" />
    <UiReferenceSearch v-if="pilotReference" ref="referenceSearch" :system="referenceSystem" />
  </UApp>
</template>

<style>
html[data-theme] {
  --enoa-material: url('/assets/enoa-materials/void-fractal-backdrop.webp');
  --theme-bg: var(--theme-canvas);
  --theme-bg-deep: var(--theme-canvas);
  --theme-heading-rgb: var(--theme-text-rgb);
  --theme-contrast-rgb: var(--theme-text-rgb);
  --theme-page-bg: linear-gradient(var(--enoa-material-veil, rgb(0 0 0 / .30)), var(--theme-canvas) 68vh), var(--enoa-material) center top / 100% auto no-repeat, var(--theme-canvas);
  --ds-focus: var(--theme-focus);
}
html[data-theme="shamas"] {
  --enoa-material: url('/assets/enoa-materials/shamas-fractal-backdrop.webp');
  --enoa-material-veil: rgb(33 16 11 / .76);
}
html[data-theme="manu"] {
  --enoa-material: url('/assets/enoa-materials/manu-fractal-backdrop.webp');
  --enoa-material-veil: rgb(15 27 41 / .89);
}
html[data-theme="madness"] {
  --enoa-material: url('/assets/enoa-materials/madness-fractal-backdrop.webp');
  --enoa-material-veil: rgb(21 13 33 / .24);
}
html[data-theme] .site-page-frame { min-height: 100vh; background: var(--theme-page-bg); }
.site-page-frame.with-sidebar{padding-left:68px}
@media (max-width:760px){
  .site-page-frame.with-sidebar{padding-left:0;padding-bottom:54px}
  .site-page-frame.with-sidebar.pilot-reference-frame{padding-bottom:var(--ds-mobile-nav-space)}
  .site-sidebar.site-sidebar-desktop-only{display:none}
}
</style>
