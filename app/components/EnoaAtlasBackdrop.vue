<script setup>
const rugs = [
  { id: 'ardabil', label: 'Ардебильский ковёр', source: 'https://commons.wikimedia.org/wiki/File:Ardabil_Carpet.jpg' },
  { id: 'pazyryk', label: 'Пазырыкский ковёр', source: 'https://commons.wikimedia.org/wiki/File:Pazyryk_carpet_(10169022503).jpg' },
  { id: 'simonetti', label: 'Ковёр Симонетти', source: 'https://www.metmuseum.org/art/collection/search/452100' },
  { id: 'anhalt', label: 'Ковёр Анхальт', source: 'https://www.metmuseum.org/art/collection/search/450716' },
  { id: 'shyrdak', label: 'Шырдак · Кыргызстан', source: 'https://www.britishmuseum.org/collection/object/W_As1996-13-7' },
  { id: 'ala', label: 'Ала-кийиз · Кыргызстан', source: 'https://ich.unesco.org/en/USL/ala-kiyiz-and-shyrdak-art-of-kyrgyz-traditional-felt-carpets-00693' },
  { id: 'tekke', label: 'Теке · Туркменистан', source: 'https://www.metmuseum.org/art/collection/search/447504' },
  { id: 'yomut', label: 'Йомут · Туркменистан', source: 'https://www.metmuseum.org/art/collection/search/452596' },
]

const { theme } = useKnotTheme()
const props = defineProps({ settings: Boolean })
const motion = defineModel('motion', { type: String })
const motif = useCookie('tkk-rug', { default: () => 'ardabil', maxAge: 31536000, sameSite: 'lax' })
const rotate = useCookie('tkk-rug-cycle', { default: () => false, maxAge: 31536000, sameSite: 'lax' })
const choice = computed({
  get: () => motif.value === 'none' || rugs.some(rug => rug.id === motif.value) ? motif.value : 'ardabil',
  set: id => { motif.value = id },
})
const current = ref(choice.value)
const reference = computed(() => rugs.find(rug => rug.id === choice.value))
const reduced = ref(true)

watch(choice, id => { current.value = id })
watch([choice, rotate, reduced, () => motion.value, () => props.settings], (_, __, onCleanup) => {
  if (!rotate.value || reduced.value || motion.value === 'off' || !props.settings || choice.value === 'none') {
    current.value = choice.value
    return
  }

  const timer = setInterval(() => {
    if (document.hidden) return
    const index = rugs.findIndex(rug => rug.id === current.value)
    current.value = rugs[(index + 1) % rugs.length].id
  }, 24000)

  onCleanup(() => clearInterval(timer))
})

let media
function readMotionPreference() { reduced.value = media.matches }
onMounted(() => {
  media = matchMedia('(prefers-reduced-motion: reduce)')
  readMotionPreference()
  media.addEventListener('change', readMotionPreference)
})
onUnmounted(() => media?.removeEventListener('change', readMotionPreference))
</script>

<template>
  <div class="enoa-atlas-backdrop" :class="['material-' + theme, { 'is-still': motion === 'off', 'is-cycling': rotate }]" aria-hidden="true">
    <Transition name="rug">
      <img v-if="current !== 'none'" :key="current" :src="'/assets/enoa-materials/' + current + '.svg'" alt="" class="enoa-rug">
    </Transition>
  </div>
  <details v-if="settings" class="enoa-rug-settings">
    <summary class="ds-button ds-control">Настройки фона</summary>
    <div class="enoa-rug-options">
      <label for="enoa-rug-choice">Ковровый орнамент</label>
      <select id="enoa-rug-choice" v-model="choice">
        <option v-for="rug in rugs" :key="rug.id" :value="rug.id">{{ rug.label }}</option>
        <option value="none">Без орнамента</option>
      </select>
      <label class="enoa-rug-cycle">
        <input v-model="rotate" type="checkbox" :disabled="choice === 'none'">
        Медленно менять узоры
      </label>
      <label for="enoa-motion-choice">Движение</label>
      <select id="enoa-motion-choice" v-model="motion">
        <option value="full">Обычное</option>
        <option value="low">Приглушённое</option>
        <option value="off">Без движения</option>
      </select>
      <a v-if="reference" :href="reference.source" target="_blank" rel="noopener noreferrer">Исторический образец</a>
    </div>
  </details>
</template>

<style scoped>
.enoa-atlas-backdrop {
  position: absolute;
  z-index: 0;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  background: radial-gradient(ellipse at center, transparent 30%, rgb(0 0 0 / .26)), var(--enoa-material) center / cover;
}
.enoa-atlas-backdrop::before {
  position: absolute;
  inset: -8%;
  content: '';
  opacity: .42;
  background: radial-gradient(ellipse at 70% 30%, rgba(var(--theme-accent-rgb), .12), transparent 50%);
}
.enoa-atlas-backdrop.material-manu::before {
  background: linear-gradient(116deg, transparent 36%, rgba(var(--theme-accent-rgb), .10) 49%, transparent 63%);
  animation: material-light 34s ease-in-out infinite alternate;
}
.enoa-atlas-backdrop.material-madness::before {
  background: radial-gradient(ellipse at 25% 20%, rgba(var(--theme-accent-rgb), .25), transparent 48%),
    radial-gradient(ellipse at 84% 68%, rgb(116 92 224 / .24), transparent 52%);
  animation: material-light 28s ease-in-out infinite alternate-reverse;
}
@keyframes material-light {
  from { transform: translate(-8%, -4%); }
  to { transform: translate(8%, 4%); }
}
.is-still.enoa-atlas-backdrop::before { animation: none !important; }
.enoa-rug {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: .17;
  mix-blend-mode: screen;
  filter: grayscale(1);
  mask-image: linear-gradient(90deg, #000, #0007 7%, #0002 14%, transparent 21% 79%, #0002 86%, #0007 93%, #000);
}
.rug-enter-active, .rug-leave-active { transition: opacity .8s ease-in-out; }
.is-cycling .rug-enter-active, .is-cycling .rug-leave-active { transition-duration: 3.5s; }
.rug-enter-from, .rug-leave-to { opacity: 0; }
.is-still .enoa-rug { transition: none !important; }

.enoa-rug-settings { position: absolute; z-index: 35; left: 90px; bottom: 30px; }
.enoa-rug-settings summary { cursor: pointer; list-style: none; }
.enoa-rug-settings summary::-webkit-details-marker { display: none; }
.enoa-rug-options {
  position: absolute;
  bottom: calc(100% + 8px);
  width: min(270px, calc(100vw - 32px));
  display: grid;
  gap: 10px;
  padding: 14px;
  border: 1px solid var(--ds-control-border);
  border-radius: var(--ds-control-radius);
  background: var(--theme-surface);
  color: var(--theme-text);
  font: 500 .875rem/1.4 var(--ds-sans);
}
.enoa-rug-options select { min-height: 44px; padding: 6px; border: 1px solid var(--theme-border-strong); border-radius: 6px; }
.enoa-rug-options a { color: var(--theme-accent-strong); text-decoration: underline; text-underline-offset: 3px; }
.enoa-rug-cycle { display: flex; gap: 8px; align-items: center; }
.enoa-rug-options :focus-visible { outline: 2px solid var(--theme-focus); outline-offset: 2px; }
@media (max-width: 760px) {
  .enoa-rug-settings { left: 16px; bottom: calc(84px + env(safe-area-inset-bottom)); }
  .enoa-rug { mask-image: linear-gradient(90deg, #0008, transparent 18% 82%, #0008); }
}
@media (prefers-reduced-motion: reduce) {
  .rug-enter-active, .rug-leave-active { transition: none !important; }
  .enoa-atlas-backdrop::before { animation: none !important; }
}
</style>
