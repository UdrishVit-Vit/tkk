<script setup>
const rugs = ['ardabil', 'pazyryk', 'simonetti', 'anhalt', 'shyrdak', 'ala', 'tekke', 'yomut']
const homeRugsByTheme = {
  void: ['01-london', '02-lacma', '10-anhalt', '13-safi', '21-hereke', '23-tabriz', '28-kashmir', '33-qing'],
  shamas: ['04-clark', '06-behague', '08-savonnerie', '11-chelsea', '15-bellini', '17-altyn-asyr',
    '19-lotto', '26-kashan', '29-tekke'],
  manu: ['25-nain', '05-baroda', '12-vienna', '16-baharestan', '22-isfahan', '24-qom', '27-kerman',
    '32-aubusson', '34-beni-ourain'],
  madness: ['35-pixel-weave', '03-pazyryk', '07-mughal', '09-rothschild', '14-mamluk', '18-holbein',
    '20-ushak', '30-kazak', '31-azerbaijan'],
}
const { theme } = useKnotTheme()
const props = defineProps({ home: Boolean, motion: String })
const motif = useCookie('tkk-rug')
const fallback = computed(() => motif.value === 'none' || rugs.includes(motif.value) ? motif.value : rugs[0])
const homeRugs = computed(() => homeRugsByTheme[theme.value] ?? homeRugsByTheme.void)
const homeIndex = ref(0)
const homeRugPath = rug => `/assets/enoa-materials/carpet-backgrounds/${rug}.webp`
const current = computed(() => {
  if (props.home) return homeRugPath(homeRugs.value[homeIndex.value])
  if (fallback.value === 'none') return null
  return `/assets/enoa-materials/${fallback.value}.svg`
})
const reduced = ref(true)
const cycling = computed(() => props.home && !reduced.value && props.motion !== 'off')

watch([cycling, homeRugs], ([enabled, selection], [, previousSelection], onCleanup) => {
  if (selection !== previousSelection) homeIndex.value = 0
  if (!enabled) return
  let active = true
  let loading = false
  const timer = setInterval(async () => {
    if (document.hidden || loading) return
    loading = true
    const next = (homeIndex.value + 1) % selection.length
    const image = new Image()
    image.src = homeRugPath(selection[next])
    try {
      await image.decode()
    } catch {
      // Leave the current design in place and retry at the next interval.
      return
    } finally {
      loading = false
    }
    if (active && !document.hidden) homeIndex.value = next
  }, 48000)
  onCleanup(() => {
    active = false
    clearInterval(timer)
  })
}, { flush: 'sync' })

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
  <div class="enoa-atlas-backdrop" :class="['material-' + theme, { 'is-still': motion === 'off', 'is-cycling': cycling, 'is-home': home }]" aria-hidden="true">
    <svg v-if="home" class="enoa-orbits" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" focusable="false">
      <path d="M800 95 1175 450 800 805 425 450Z M800 -65 1350 450 800 965 250 450Z M-40 780 Q330 240 780 155 T1640 275 M-40 145 Q425 135 800 450 T1630 775" />
      <circle cx="800" cy="450" r="270" stroke-dasharray="2 12" />
    </svg>
    <Transition name="rug" :mode="cycling ? 'out-in' : undefined">
      <div v-if="home && current" :key="current" class="enoa-rug enoa-rug-edges">
        <div class="enoa-rug-edge"><img :src="current" alt=""></div>
        <div class="enoa-rug-edge"><img :src="current" alt=""></div>
      </div>
      <img v-else-if="current" :key="'interior:' + current" :src="current" alt="" class="enoa-rug">
    </Transition>
  </div>
</template>

<style scoped>
.enoa-atlas-backdrop {
  position: absolute;
  z-index: 0;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  background:
    radial-gradient(ellipse at center, transparent 30%, rgb(0 0 0 / .26)),
    linear-gradient(var(--enoa-material-veil, transparent), var(--enoa-material-veil, transparent)),
    var(--enoa-material) center / cover;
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
.enoa-orbits {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  fill: none;
  stroke: color-mix(in srgb, var(--atlas-orbit) 35%, transparent);
}
.enoa-atlas-backdrop.is-home {
  background: var(--enoa-material) center / cover no-repeat, var(--theme-canvas);
}
.enoa-atlas-backdrop.is-home::before { content: none; }
.is-home.material-madness .enoa-orbits path { stroke-dasharray: 7 4 1 8; }
.is-home .enoa-rug {
  --rug-opacity: .10;
  mask-image: linear-gradient(90deg, #000 0%, #000b 7%, #0005 16%, transparent 28% 72%, #0005 84%, #000b 93%, #000 100%);
}
.is-home.material-shamas .enoa-rug { filter: grayscale(1) sepia(.33) contrast(1.16); }
.is-home.material-manu .enoa-rug { filter: grayscale(1) brightness(1.16); }
@media (max-width: 760px) {
  .enoa-orbits { opacity: .65; }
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
  opacity: var(--rug-opacity, .17);
  mix-blend-mode: screen;
  filter: grayscale(1);
  mask-image: linear-gradient(90deg, #000, #0007 7%, #0002 14%, transparent 21% 79%, #0002 86%, #0007 93%, #000);
}
.enoa-rug-edges { display: flex; }
.enoa-rug-edge { position: relative; width: 50%; overflow: hidden; }
.enoa-rug-edge img {
  position: absolute;
  inset-block: 0;
  left: 0;
  width: 200%;
  max-width: none;
  height: 100%;
  object-fit: cover;
  object-position: left 38%;
}
.enoa-rug-edge + .enoa-rug-edge img {
  left: auto;
  right: 0;
  object-position: right 38%;
}
.rug-enter-active, .rug-leave-active { transition: opacity .8s ease-in-out; }
.is-cycling .rug-leave-active { transition: opacity 4s ease-in-out; }
.is-cycling .rug-enter-active { transition: opacity 5s ease-in-out .35s; }
.rug-enter-from, .rug-leave-to { opacity: 0; }
.is-still .enoa-rug { transition: none !important; }

@media (min-width: 761px) {
  .enoa-atlas-backdrop.is-home { left: 68px; }
}
@media (max-width: 760px) {
  .is-home .enoa-rug { --rug-opacity: .07; }
  .enoa-rug-edge { width: 100%; }
  .enoa-rug-edge img { width: 100%; object-position: center 38%; }
  .enoa-rug-edge + .enoa-rug-edge { display: none; }
  .enoa-rug { mask-image: linear-gradient(90deg, #0008, transparent 18% 82%, #0008); }
}
@media (prefers-reduced-motion: reduce) {
  .rug-enter-active, .rug-leave-active { transition: none !important; }
  .enoa-atlas-backdrop::before { animation: none !important; }
}
</style>
