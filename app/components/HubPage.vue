<script setup>
import { DND55E_CLASSES } from '~/data/dnd55e/catalogues.js'
import { mergeArchetypes2024 } from '~/data/dnd55e/classArchetypes2024.js'
import { SYSTEMS, POOL, IMG, nodeImg, classImg, layoutPoints, entriesFor } from '~/data/hub.js'
import { useKnotCanvas } from '~/composables/useKnotCanvas.js'
import { FRACTAL_WEAVE_THEMES, fractalWeaveMapColors, isFractalWeaveRoute } from '~/data/fractalWeave.js'
import { SECTION_ROUTES_BY_SYSTEM } from '~/data/sectionRoutes.js'
import { WEAVE_TRACE, WEAVE_ECHO } from '~/data/cosmogramThreads.js'

const props = defineProps({
  initialSystem: { type: String, default: '' },
  initialSection: { type: String, default: '' },
  initialClass: { type: String, default: '' },
  classRouteBase: { type: String, default: '' },
  syncQuery: { type: Boolean, default: true }
})

const route = useRoute()
const router = useRouter()
const { theme: selectedTheme } = useKnotTheme()
const pilot = computed(() => isFractalWeaveRoute(route.path))
const livingHub = computed(() => route.path.replace(/\/$/, "") === "/lore")
const slots = useSlots()
const customLore = computed(() => livingHub.value && Boolean(slots.lore))
const motionPreference = useCookie("tkk-motion", { default: () => "full", sameSite: "lax", maxAge: 31536000 })
const homeAtlas = computed(() => route.path === '/' && state.view === 'home')
const selectedThread = ref(null)
const sparkTarget = ref(null)
const homePaths = { '5e': '/dnd5e', '2024': '/dnd55e', pf: '/pf2e', lore: '/lore' }
const homeLabels = { '5e': 'D&D 2014', '2024': 'D&D 2024', pf: 'Pathfinder 2e', lore: 'LORE' }
let activationTimer
onUnmounted(() => clearTimeout(activationTimer))

const loreRoutes = SECTION_ROUTES_BY_SYSTEM.lore
const nextLoreRoute = ref(null)
const hoveredLoreRoute = ref(null)
const focusedLoreRoute = ref(null)
const previousLoreRoute = useState("lore-previous-route", () => null)
const highlightedLoreRoute = computed(() => nextLoreRoute.value || focusedLoreRoute.value || hoveredLoreRoute.value)
let removeLoreRouteHook

function beginLoreNavigation(event, destination) {
  if (event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  nextLoreRoute.value = destination
}

onMounted(() => {
  if (!livingHub.value) return
  removeLoreRouteHook = router.afterEach((destination, source, failure) => {
    if (!failure && source.path.replace(/\/$/, "") === "/lore" && Object.values(loreRoutes).includes(destination.path)) {
      previousLoreRoute.value = destination.path
    }
    nextLoreRoute.value = null
  })
})
onUnmounted(() => removeLoreRouteHook?.())
const pilotPalette = computed(() => FRACTAL_WEAVE_THEMES[selectedTheme.value])
const sparkMaskId = `spark-occlusion-${useId().replace(/[^a-z0-9_-]/gi, '')}`
const sparkFadeId = `spark-fade-${useId().replace(/[^a-z0-9_-]/gi, '')}`

const state = reactive({
  view: 'home', active: null, group: null, section: null, cls: null, overlay: null,
  theme: selectedTheme.value, authed: false, bookmarks: [], query: '', cardQuery: '', classToolMessage: '', infOpen: false, invOpen: false,
  classMode: 'base', baseSource: '', activeArchetype: null, archetypeSource: 'all', classCardTab: 'skills', classHitsOpen: true, classProfOpen: true,
  classEquipOpen: true, classTableOpen: false, classFilterOpen: false, classFilterTouched: false, classFeatureSource: 'all',
  classFeatureLevel: 'all', classFeatureSubclass: 'base', subclassesOpen: false, openSubclass: null
})

const mobileMoreOpen = ref(false)
const mobileNavCurrent = computed(() => mobileMoreOpen.value ? 'more' : state.overlay || (state.active ? '' : 'home'))
const mobilePanels = ['search', 'bookmarks', 'systems', 'more']

watch(() => route.query.panel, (panel, previous) => {
  if (mobilePanels.includes(panel)) {
    mobileMoreOpen.value = panel === 'more'
    state.overlay = panel === 'more' ? null : panel
  } else if (mobilePanels.includes(previous)) {
    mobileMoreOpen.value = false
    state.overlay = null
  }
}, { immediate: true })

function selectMobileNav(action) {
  if (action === 'home') return mobileHome()
  if (action === 'more') {
    state.overlay = null
    mobileMoreOpen.value = !mobileMoreOpen.value
    return
  }
  openMobileOverlay(action)
}

function openMobileOverlay(name) {
  const trigger = pilot.value && mobileMoreOpen.value ? document.querySelector('.ds-mobile-nav__item[aria-expanded=true]') : null
  mobileMoreOpen.value = false
  toggleOverlay(name, trigger)
}

function mobileCentralBack() {
  if (state.cls) {
    closeClass()
    return
  }
  if (state.section) {
    if (props.initialSection) {
      navigateTo(state.active === '2024' ? '/dnd55e' : state.active === 'lore' ? '/lore' : '/dnd5e')
    } else {
      state.section = null
    }
    return
  }
  if (props.initialSystem) {
    navigateTo('/')
    return
  }
  recenter()
}

function closeLoreHistory() {
  if (props.initialSection && state.active === 'lore') {
    navigateTo('/lore')
    return
  }
  state.section = null
}

function mobileHome() {
  mobileMoreOpen.value = false
  state.overlay = null
  if (props.initialSystem || route.path !== '/') navigateTo('/')
  else recenter()
}

watch(() => state.theme, value => { selectedTheme.value = value })
watch(selectedTheme, value => { state.theme = value })

// classdata.js статически тянет importedClassArchetypes.js (~1 МБ) и нужен
// только когда открыта карточка класса. Грузим его по требованию, чтобы он не
// попадал в бандл главной/хаб-карты, где детали классов не показываются.
const classDataMap = shallowRef(null)
const classDetails2024 = shallowRef(null)
let classDetailsPromise = null
let classDataPromise = null
function loadClassData() {
  if (!classDataPromise) {
    classDataPromise = import('~/data/classdata.js').then((m) => {
      classDataMap.value = m.CLASSDATA
      return m.CLASSDATA
    }).catch((error) => {
      classDataPromise = null
      throw error
    })
  }
  const requests = [classDataPromise]
  if (state.active === '2024') {
    if (!classDetailsPromise) {
      classDetailsPromise = import('~/data/dnd55e/classdata2024.js').then((m) => {
        classDetails2024.value = m.DND55E_CLASS_DETAILS
      }).catch((error) => {
        classDetailsPromise = null
        throw error
      })
    }
    requests.push(classDetailsPromise)
  }
  return Promise.all(requests)
}
watch(() => [state.cls, state.active], ([cls]) => { if (cls) return loadClassData() })

const CLASS_QUERY = {
  'Бард': 'bard',
  'Варвар': 'barbarian',
  'Воин': 'fighter',
  'Волшебник': 'wizard',
  'Дрифтер': 'drifter',
  'Друид': 'druid',
  'Жрец': 'cleric',
  'Изобретатель': 'inventor',
  'Колдун': 'warlock',
  'Монах': 'monk',
  'Паладин': 'paladin',
  'Плут': 'rogue',
  'Следопыт': 'ranger',
  'Чародей': 'sorcerer',
  'Шаман': 'shaman'
}
const CLASS_FROM_QUERY = Object.fromEntries(Object.entries(CLASS_QUERY).map(([name, slug]) => [slug, name]))
const classSlug = (name) => CLASS_QUERY[name] || ''
const featureSlug = value => String(value || '')
  .toLowerCase()
  .replace(/ё/g, 'е')
  .replace(/[^a-zа-я0-9]+/giu, '-')
  .replace(/^-+|-+$/g, '')
const classFeatureId = (...parts) => parts.map(featureSlug).filter(Boolean).join('--')
// Справочник умений у каждой редакции свой: /dnd5e/class-features и /dnd55e/class-features.
const featureRefBase = system => (system === '2024' ? '/dnd55e' : '/dnd5e')
const classFeatureUrl = (id, system) => `${featureRefBase(system)}/class-features?feature=${encodeURIComponent(id)}`

if (!props.initialClass && route.query.section === 'classes' && route.query.class && CLASS_FROM_QUERY[route.query.class]) {
  navigateTo(`/dnd5e/classes/${route.query.class}`, { replace: true })
}
if (!props.initialSystem && route.path === '/' && route.query.system === '5e' && !route.query.section && !route.query.class) {
  navigateTo('/dnd5e', { replace: true })
}
if (!props.initialSystem && route.path === '/' && route.query.system === '2024' && !route.query.section && !route.query.class) {
  navigateTo('/dnd55e', { replace: true })
}
if (!props.initialSystem && route.path === '/' && route.query.system === 'lore' && !route.query.section && !route.query.class) {
  navigateTo('/lore', { replace: true })
}

// Allow deep-linking straight into a system map, e.g. /dnd5e (used by the
// races page's central node to jump back to "D&D 5e" instead of the home view).
const initialSystem = props.initialSystem || route.query.system
if (initialSystem && SYSTEMS.some(s => s.id === initialSystem)) {
  state.view = 'system'
  state.active = initialSystem
}
const initialSection = props.initialSection || null
if (initialSection) state.section = initialSection
const initialClass = props.initialClass || null
if (initialClass) {
  if (!state.active) {
    state.view = 'system'
    state.active = '5e'
  }
  state.section = 'Классы'
  state.cls = initialClass
}

watch(() => [props.initialSystem, props.initialSection, props.initialClass], ([system, section, cls]) => {
  if (!system && !section && !cls) return
  if (system && SYSTEMS.some(s => s.id === system)) {
    state.view = 'system'
    state.active = system
  }
  if (section) state.section = section
  if (cls) {
    state.section = 'Классы'
    state.cls = cls
  } else if (section === 'Классы') {
    state.cls = null
  }
  state.baseSource = ''
  state.classMode = 'base'
  state.activeArchetype = null
  state.classCardTab = 'skills'
  state.classHitsOpen = true
  state.classProfOpen = true
  state.classEquipOpen = true
  state.classTableOpen = false
  state.classFilterOpen = false
  state.classFilterTouched = false
  state.classFeatureSource = 'all'
  state.classFeatureLevel = 'all'
  state.classFeatureSubclass = 'base'
  state.subclassesOpen = false
  state.openSubclass = null
})

// Keep only the selected system in the root map query. Class pages have clean
// routes such as /dnd5e/classes/bard.
watch(() => state.active, (id) => {
  if (!props.syncQuery) return
  const next = { ...route.query }
  if (id) next.system = id
  else delete next.system
  delete next.section
  delete next.class
  router.replace({ query: next })
})

const canvasEl = ref(null)
const { start, stop } = useKnotCanvas(canvasEl, 46, selectedTheme, pilotPalette, livingHub, motionPreference)
const showLegacyCanvas = computed(() => !homeAtlas.value && !customLore.value)
watch(showLegacyCanvas, visible => visible ? nextTick(start) : stop())
onMounted(() => { if (showLegacyCanvas.value) start() })
onUnmounted(stop)

function onKeydown(event) {
  if (event.key !== 'Escape') return
  if (pilot.value) {
    // Reka UI handles Escape and focus trapping in its search dialog.
    if (state.overlay !== 'search' && state.overlay) closeOverlay()
    else if (mobileMoreOpen.value) mobileMoreOpen.value = false
    return
  }
  state.overlay = null
  state.section = null
}
onMounted(() => document.addEventListener('keydown', onKeydown))
onUnmounted(() => document.removeEventListener('keydown', onKeydown))

const fit = ref(1)
const center = reactive({ x: 0, y: 0 })
function applyFit() {
  center.x = window.innerWidth / 2 + 34
  center.y = window.innerHeight / 2
  if (homeAtlas.value) {
    fit.value = Math.min(1.18, (window.innerHeight - 112) / 620, (window.innerWidth - 100) / 620)
    return
  }
  if (livingHub.value) {
    fit.value = Math.min(1.14, (window.innerWidth - 112) / 1000, (window.innerHeight - 90) / 828)
    return
  }
  const sys = state.view === 'system'
  const wide = sys && state.section === 'Классы'
  const HW = wide ? 712 : 645, HH = wide ? 470 : 500
  fit.value = sys ? Math.max(0.5, Math.min(1, (window.innerWidth/2 - 90)/HW, (window.innerHeight/2 - 28)/HH)) : 1
}
onMounted(() => { applyFit(); window.addEventListener('resize', applyFit) })
onUnmounted(() => window.removeEventListener('resize', applyFit))
watch(() => [state.view, state.section], applyFit)

function selectSystem(id) {
  const path = homePaths[id]
  if (path && !props.initialSystem) {
    if (selectedThread.value) return
    const animate = homeAtlas.value
      && window.matchMedia('(min-width: 761px) and (prefers-reduced-motion: no-preference)').matches
    if (!animate) return navigateTo(path)

    selectedThread.value = id
    const node = vm.value.nodes.find(item => item.systemId === id)
    if (node) sparkTarget.value = { x: node.sparkOccluder.x * fit.value, y: node.sparkOccluder.y * fit.value }
    activationTimer = setTimeout(async () => {
      try {
        await navigateTo(path)
      } finally {
        selectedThread.value = null
        sparkTarget.value = null
      }
    }, 460)
    return
  }
  Object.assign(state, { view:'system', active:id, group:null, section:null, overlay:null })
}
function recenter() { Object.assign(state, { view:'home', active:null, group:null, section:null }) }
function goUp() {
  const sys = SYSTEMS.find(x => x.id === state.active)
  if (state.cls) closeClass()
  else if (state.section && props.initialSection) {
    navigateTo(systemHome(state.active))
  }
  else if (state.section) state.section = null
  else if (sys?.groups && state.group != null) { state.group = null; state.section = null }
  else recenter()
}
function crumbSystem() {
  const sys = SYSTEMS.find(x => x.id === state.active)
  if (sys?.groups) { state.group = null; state.section = null } else recenter()
}
// "Расы и происхождения" (D&D 5e/2014) and "Виды" (D&D 5.5e/2024) are different
// rulesets with their own terms — each gets its own page branch instead of
// sharing one /races list, the same way Pathfinder will get its own branch.
const SYSTEM_HOME = { '5e': '/dnd5e', '2024': '/dnd55e', pf: '/pf2e', lore: '/lore' }
function systemHome(id) { return SYSTEM_HOME[id] || '/dnd5e' }
function openSection(name) {
  const sectionRoute = SECTION_ROUTES_BY_SYSTEM[state.active]?.[name]
  if (sectionRoute) { navigateTo(sectionRoute); return }
  state.section = state.section === name ? null : name; state.cls = null
}
function openClass(name) {
  const nextClass = state.cls === name ? null : name
  const routeBase = props.classRouteBase || (state.active === '5e' ? '/dnd5e/classes' : '')
  if (routeBase) {
    if (nextClass && classSlug(nextClass)) navigateTo(`${routeBase}/${classSlug(nextClass)}`)
    else navigateTo(routeBase)
    return
  }
  state.cls = nextClass
  state.infOpen = false
  state.invOpen = false
  state.baseSource = ''
  state.classMode = 'base'
  state.activeArchetype = null
  state.archetypeSource = 'all'
  state.classCardTab = 'skills'
  state.classHitsOpen = true
  state.classProfOpen = true
  state.classEquipOpen = true
  state.classTableOpen = false
  state.classFilterOpen = false
  state.classFilterTouched = false
  state.classFeatureSource = 'all'
  state.classFeatureLevel = 'all'
  state.classFeatureSubclass = 'base'
  state.subclassesOpen = false
  state.openSubclass = null
}
function closeClass() {
  const routeBase = props.classRouteBase || (state.active === '5e' ? '/dnd5e/classes' : '')
  if (routeBase) {
    navigateTo(routeBase)
    return
  }
  state.cls = null
}
// Central section knot on a standalone section page (e.g. /dnd55e/classes): the
// knot *is* the current section, so re-selecting it would navigate to the same
// route and look dead. Instead step back one level — close an open class card,
// otherwise return to the system map (mirrors the species catalogue's centre).
function centreSectionClick() {
  if (props.initialSection) {
    if (state.cls) { closeClass(); return }
    navigateTo(systemHome(state.active))
    return
  }
  openSection(state.section)
}
let overlayTrigger = null
function toggleOverlay(name, trigger = null) {
  if (state.overlay === name) { closeOverlay(); return }
  if (pilot.value) overlayTrigger = trigger || document.activeElement
  state.overlay = name
}
function closeOverlay() {
  state.overlay = null
  if (pilot.value) {
    const trigger = overlayTrigger
    overlayTrigger = null
    nextTick(() => trigger?.isConnected && trigger.focus())
  }
}
function stopClick(e) { e?.stopPropagation?.() }

// ---- node / connector / marker builders (ported 1:1 from the prototype) ----
function emblem(i) {
  const st = 'rgba(232,226,208,.92)'
  const r2 = (k) => { const v = Math.sin((i+1)*(k*12.9+7.3))*43758.5; return v - Math.floor(v) }
  const axes = [3,4,5,6,4,6,5,4][i%8]
  const ry = 12 + Math.round(r2(1)*7)
  const step = 180/axes
  let g = ''
  for (let a=0;a<axes;a++) g += '<ellipse rx="36" ry="'+ry+'" transform="rotate('+(a*step).toFixed(1)+')"/>'
  if (r2(2)>0.5) { const ir=20; for (let a=0;a<axes;a++) g += '<ellipse rx="'+ir+'" ry="'+Math.round(ir*0.42)+'" transform="rotate('+(a*step+step/2).toFixed(1)+')"/>' }
  const cr = 5 + Math.round(r2(3)*4)
  g += '<circle r="'+cr+'"/>'
  if (r2(4)>0.45) g += '<circle r="26" stroke-dasharray="1.5 5" opacity="0.55"/>'
  if (r2(5)>0.6) g += '<circle r="42" stroke-dasharray="1 7" opacity="0.4"/>'
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100"><g fill="none" stroke="'+st+'" stroke-width="1.2">'+g+'</g></svg>'
  return 'data:image/svg+xml,'+encodeURIComponent(svg)
}

function mkNode(o, th) {
  const gs = 1
  const src = o.img || o.mask || null
  const hasImg = !!src
  const shimmer = !!o.mask && !o.img
  const blur = (hasImg ? (o.active?12:7) : (o.active?16:8)) * gs
  const ga = o.active ? '0.5' : '0.2'
  const gap = o.home ? 1 : Math.round(o.knot*0.12)+6
  const dc = th.disc || '7,8,12'
  const discScale = th.discScale || 1.16
  const screenOpaqueAsset = !pilot.value && selectedTheme.value === 'manu' && typeof src === 'string' && src.endsWith('/shaman.png')
  const manuShadow = o.active
    ? 'brightness(1.26) contrast(1.08) drop-shadow(0 6px 10px rgba(3,7,13,.38)) drop-shadow(0 0 17px rgba(204,219,238,.32))'
    : 'brightness(1.14) contrast(1.06) drop-shadow(0 4px 7px rgba(3,7,13,.3)) drop-shadow(0 0 9px rgba(204,219,238,.18))'
  const knotFilter = !pilot.value && selectedTheme.value === 'manu'
    ? manuShadow
    : 'drop-shadow(0 0 '+blur+'px '+th.glow+ga+'))'
  const mantraFrame = o.frame === 'mantra'
  const frameKnot = o.frameKnot || o.knot
  const frameRadius = mantraFrame ? '2px' : '7px'
  return {
    label: o.label, sub: o.sub || '', systemId: o.systemId, onClick: o.onClick || null, to: o.to, hubCenter: o.hubCenter,
    sparkOccluder: { x:o.x, y:o.y, r:Math.max(18, o.knot*0.72) },
    noImg: !hasImg,
    hasFrame: o.frame === 'diamond' || mantraFrame,
    hasMantraFrame: mantraFrame,
    frameStyle: { position:'absolute', left:'0', top:'0',
      width:Math.round(frameKnot*1.42)+'px', height:Math.round(frameKnot*1.42)+'px',
      transform:'translate(-50%,-50%) rotate(45deg)',
      border:'1px solid '+th.thread+(o.active?0.85:(mantraFrame?0.38:0.5))+')', borderRadius:frameRadius,
      boxShadow:mantraFrame?'inset 0 0 10px '+th.glow+'0.035)':'0 0 14px '+th.glow+(o.active?0.3:0.16)+'), inset 0 0 12px '+th.glow+'0.06)',
      pointerEvents:'none', transition:'border-color .4s, box-shadow .4s' },
    frameOuterStyle: { position:'absolute', left:'0', top:'0',
      width:Math.round(frameKnot*1.82)+'px', height:Math.round(frameKnot*1.82)+'px',
      transform:'translate(-50%,-50%) rotate(45deg)',
      border:'1px solid '+th.thread+(o.active?0.4:0.17)+')', borderRadius:'1px',
      pointerEvents:'none' },
    frameInnerStyle: { position:'absolute', left:'0', top:'0',
      width:Math.round(frameKnot*0.94)+'px', height:Math.round(frameKnot*0.94)+'px',
      transform:'translate(-50%,-50%) rotate(45deg)',
      border:'1px dotted '+th.thread+(o.active?0.58:0.26)+')', borderRadius:'1px',
      pointerEvents:'none' },
    boxStyle: { position:'absolute', left:o.cx, top:'50%', width:'0', height:'0',
      transform:'translate('+o.x+'px,'+o.y+'px) scale('+o.scale+')', transformOrigin:'center', opacity:o.opacity,
      transition:'transform .5s cubic-bezier(.34,1.3,.5,1), opacity .55s ease',
      cursor:(o.opacity && o.onClick)?'pointer':'default', pointerEvents:o.opacity?'auto':'none', color:o.color },
    knotStyle: { position:'absolute', left:'0', top:'0', transform:'translate(-50%,-50%)',
      width:o.knot+'px', height:o.knot+'px', color:o.color,
      filter:knotFilter,
      mixBlendMode:screenOpaqueAsset?'screen':'normal',
      WebkitMaskImage:screenOpaqueAsset?'radial-gradient(ellipse 50% 54% at center,#000 58%,rgba(0,0,0,.72) 74%,transparent 100%)':'none',
      maskImage:screenOpaqueAsset?'radial-gradient(ellipse 50% 54% at center,#000 58%,rgba(0,0,0,.72) 74%,transparent 100%)':'none',
      transition:'filter .45s, color .5s, transform .45s cubic-bezier(.34,1.4,.5,1)',
      backgroundImage: hasImg && !o.home ? ('url("'+src+'")') : 'none',
      '--atlas-sigil': o.home && hasImg ? `url("${src}")` : undefined,
      backgroundSize:'contain', backgroundRepeat:'no-repeat', backgroundPosition:'center',
      animation: !o.onClick ? 'none' : hasImg ? (shimmer ? ('knotTwinkle '+(o.active?2.8:4.8)+'s ease-in-out infinite') : 'none') : ('knotSpin '+(o.active?70:150)+'s linear infinite') },
    discStyle: { position:'absolute', left:'0', top:'0', transform:'translate(-50%,-50%)',
      width:Math.round(o.knot*discScale)+'px', height:Math.round(o.knot*discScale)+'px', borderRadius:'50%',
      background:th.discBg || 'radial-gradient(circle, rgba('+dc+',1) 44%, rgba('+dc+',0) 74%)',
      filter:th.discBlur?('blur('+th.discBlur+')'):'none', pointerEvents:'none' },
    textStyle: { position:'absolute', left:'0', top:'0', width:'180px',
      display:'flex', flexDirection:'column', alignItems:'center', gap:'2px', pointerEvents:'none',
      transform: o.labelAbove
        ? ('translate(-50%, calc(-100% - '+(Math.round(o.knot/2)+gap)+'px))')
        : ('translate(-50%, '+(Math.round(o.knot/2)+gap)+'px)') },
    labelStyle: { fontFamily:pilot.value ? "var(--ds-serif)" : "'Cormorant Garamond',serif", fontSize:(o.lsize||16)+'px', fontWeight:o.home || pilot.value ? 600 : 500,
      letterSpacing:o.home?'0':o.dense?'.05em':'.2em', textTransform:o.home?'none':'uppercase', color:o.color, opacity:pilot.value || o.active ? 1 : 0.85,
      whiteSpace:o.wrap?'normal':'nowrap', maxWidth:o.wrap?'160px':'none', textAlign:'center', lineHeight:1.18,
      textShadow:th.labelShadow || '0 0 7px rgba(5,6,10,.95), 0 0 16px rgba(5,6,10,.85), 0 1px 3px rgba(5,6,10,.95)',
      transition:'opacity .5s' },
    subStyle: { fontFamily:pilot.value ? 'var(--ds-sans)' : "'Hanken Grotesk',sans-serif", fontSize:pilot.value ? '12px' : '9px', letterSpacing:o.home?'.1em':'.32em',
      textTransform:o.home?'none':'uppercase', color:o.color, opacity:o.sub ? (pilot.value ? 1 : 0.55) : 0, textAlign:'center',
      textShadow:th.subShadow || '0 0 6px rgba(5,6,10,.95), 0 0 13px rgba(5,6,10,.85)' },
  }
}

let _ci = 0
function mkLink(d, kind, open, th) {
  const idx = _ci++
  const a  = kind==='group' ? 0.5 : (kind==='cross' ? 0.16 : (kind==='stub' ? 0.34 : (kind==='web' ? 0.16 : (open ? 0.74 : 0.42))))
  const bw = kind==='group' ? 1.7 : (kind==='cross' ? 1.1 : (kind==='stub' ? 1 : (kind==='web' ? 0.7 : (open ? 2.1 : 1.5))))
  const base = { stroke: th.thread + a + ')', strokeWidth:bw, fill:'none', strokeLinejoin:'miter', strokeLinecap:'butt',
    transition:'stroke .45s, stroke-width .45s' }
  if (kind==='cross') base.strokeDasharray = '4 10'
  // Stubs, cross-ties and the geometric web are static threads — no travelling bead.
  const noFlow = kind==='cross' || kind==='stub' || kind==='web'
  const flowA = open ? 0.5 : 0.26
  return { d, base, hasGlow:false, hasSpark:false,
    flow: noFlow ? { stroke:'none', fill:'none' } : { stroke:'rgba('+th.hi+','+flowA+')', strokeWidth:Math.max(1, bw*0.55), fill:'none',
      strokeLinejoin:'round', strokeLinecap:'round', strokeDasharray:'2 560',
      animation:'threadBead 15s linear infinite', animationDelay:(idx*0.6)+'s' } }
}

function mkLoreLink(d, open, th, kind = 'thread', to = null) {
  const ornament = kind === 'ornament'
  const lace = kind === 'lace'
  const alpha = ornament ? 0.08 : (lace ? 0.18 : (open ? 0.82 : 0.48))
  const width = ornament ? 0.7 : (lace ? 0.9 : (open ? 1.8 : 1.15))
  const base = {
    stroke: th.thread + alpha + ')',
    strokeWidth: width,
    fill: 'none',
    strokeLinejoin: 'miter',
    strokeLinecap: 'square',
    transition: 'stroke .45s, stroke-width .45s',
  }
  if (ornament) base.strokeDasharray = '1 9'
  return { d, base, to, kind, hasGlow:false, hasSpark:false, flow:{ stroke:'none', fill:'none' } }
}
function mkThread(d, open, dash, th) {
  const idx = _ci++
  const glowCols = ['255,236,196','255,210,150','214,230,255','255,224,236','226,255,236']
  const gc = glowCols[idx % glowCols.length]
  const base = { stroke: th.thread + (open?0.7:0.52) + ')', strokeWidth:open?2.2:1.7, fill:'none',
    strokeLinecap:'round', strokeLinejoin:'round', transition:'stroke .45s, stroke-width .45s' }
  if (dash) base.strokeDasharray = dash
  return { d, base,
    hasGlow:true,
    glow:{ stroke:'rgba('+gc+',0.14)', strokeWidth:'6', fill:'none', strokeLinecap:'round', strokeLinejoin:'round',
      animation:'linePulse '+(4.5+(idx%6)*0.6)+'s ease-in-out infinite', animationDelay:(idx*0.4)+'s' },
    flow:{ stroke:'rgba('+th.hi+',0.22)', strokeWidth:'1', fill:'none', strokeLinecap:'round',
      strokeDasharray:'2 560', animation:'threadBead 16s linear infinite', animationDelay:(idx*0.7)+'s' },
    hasSpark:true,
    sparkR: 2.4 + (idx%3)*0.7,
    sparkStyle:{ fill:'rgba('+gc+',0.98)', filter:'drop-shadow(0 0 5px rgba(246,208,126,0.85))' },
    sparkDur: (9 + (idx%7)*1.6) + 's',
    sparkBegin: (-(idx*1.3)) + 's'
  }
}
function mkMarker(x, y, s, open, th) {
  return {
    d: 'M '+x+' '+(y-s)+' L '+(x+s)+' '+y+' L '+x+' '+(y+s)+' L '+(x-s)+' '+y+' Z',
    style: open
      ? { stroke:'rgba(246,208,126,0.95)', strokeWidth:'1.5', fill:'rgba(238,190,98,0.95)', filter:'drop-shadow(0 0 7px rgba(236,196,120,0.9))' }
      : { stroke: th.thread+'0.66)', strokeWidth:'1', fill:'rgba(var(--theme-surface-rgb),0.95)' }
  }
}

// A drafted, "circuit-board" branch from A to B (the /dnd5e/races look):
// two right-angle bends with an axis-aligned middle run, a short perpendicular
// stub off the first bend, and a small knot bead at each bend. `i` varies the
// bend fractions so sibling branches fan out instead of overlapping.
function knotElbow(ax, ay, bx, by, i) {
  const dx = bx-ax, dy = by-ay
  const horizontal = Math.abs(dx) >= Math.abs(dy)
  const f = 0.5 + (i % 3) * 0.06
  const b1x = Math.round(ax + dx*(horizontal ? 0.42 : f))
  const b1y = Math.round(ay + dy*(horizontal ? f : 0.42))
  const b2x = Math.round(ax + dx*(horizontal ? 0.78 : f))
  const b2y = Math.round(ay + dy*(horizontal ? f : 0.78))
  const d = 'M '+ax+' '+ay+' L '+b1x+' '+b1y+' L '+b2x+' '+b2y+' L '+bx+' '+by
  const T = 13
  const stub = horizontal
    ? 'M '+b1x+' '+b1y+' L '+b1x+' '+(b1y + (dy>=0?T:-T))
    : 'M '+b1x+' '+b1y+' L '+(b1x + (dx>=0?T:-T))+' '+b1y
  return { d, beads: [[b1x, b1y, 3.4], [b2x, b2y, 3]], stub }
}

// An ember diamond that sits dim and flares as a spark passes over it, then
// fades — delay/period phase-aligned to the travelling spark so the light
// "runs" along the thread and kindles each knot in turn.
function mkEmber(x, y, s, delay, period) {
  return {
    d: 'M '+x+' '+(y-s)+' L '+(x+s)+' '+y+' L '+x+' '+(y+s)+' L '+(x-s)+' '+y+' Z',
    style: { stroke:'rgba(246,208,126,0.5)', strokeWidth:'1', fill:'rgba(238,190,98,0.9)', opacity:'0.08',
      animation:'emberFlare '+period+'s ease-in-out '+delay+'s infinite both' }
  }
}

// A slow travelling spark that crawls a closed thread path. Driven by the CSS
// motion-path timeline (same clock as the embers, so ignition stays in sync).
function mkSpark(d, dur, delay) {
  return { r:1.8,
    style:{ fill:'rgba(255,240,200,0.9)',
      filter:'drop-shadow(0 0 4px rgba(246,208,126,0.8)) drop-shadow(0 0 8px rgba(236,196,120,0.45))',
      offsetPath:"path('"+d+"')", offsetRotate:'0deg', offsetDistance:'0%',
      animation:'sparkRun '+dur+'s linear '+delay+' infinite' } }
}

const CX = 'calc(50% + 34px)'

// ---- view model: mirrors the prototype's renderVals() ----
const vm = computed(() => {
  _ci = 0
  const S = state
  const th = fractalWeaveMapColors(pilotPalette.value)
  const ink = th.ink + '0.92)'
  const inkHi = th.ink + '1)'
  const nodes = [], connectors = [], markers = [], embers = [], sparks = []
  const sysObj = S.active ? SYSTEMS.find(s => s.id === S.active) : null

  if (S.view === 'home') {
    nodes.push(mkNode({ cx:CX, x:0, y:0, scale:1, opacity:1, color:inkHi, knot:108,
      img:IMG.main, label:'', sub:'THE KNOT OF KNOTS', lsize:30, onClick:null, home:true }, th))
    const R = 166
    SYSTEMS.forEach((s, i) => {
      const ang = (-90 + i*90) * Math.PI/180
      const x = Math.cos(ang)*R, y = Math.sin(ang)*R
      nodes.push(mkNode({ cx:CX, x, y, scale:1, opacity:1, color:ink, knot:76,
        img:IMG[s.id], label:homeLabels[s.id], lsize:21, home:true, systemId:s.id, onClick:() => selectSystem(s.id) }, th))
      const transform = `rotate(${ang * 180 / Math.PI + 180}) translate(-300 -300)`
      connectors.push({ ...mkLoreLink(WEAVE_TRACE, false, th), echo: WEAVE_ECHO, systemId: s.id, transform })
    })
  } else if (S.section && S.active && sysObj) {
    const entries = entriesFor(S.active, S.section).map(e => String(e).split('|')[0].split(' · ')[0])
    const n = entries.length
    const squareForm = S.section === 'Классы'
    if (squareForm) {
      const POS = [
        [-486,-286],[-162,-286],[162,-286],[486,-286],
        [-560,-96],[-262,-96],[262,-96],[560,-96],
        [-560, 96],[-262, 96],[262, 96],[560, 96],
        [-440, 300],[0, 320],[440, 300]
      ]
      const P = (i) => POS[i] || [0,0]
      const seg = (d, dash) => connectors.push(mkThread(d, false, dash, th))
      const bead = (x, y, s) => markers.push(mkMarker(Math.round(x), Math.round(y), s||4, false, th))
      ;[5,6,9,10].forEach(i => { seg('M0 0 L '+P(i)[0]+' '+P(i)[1]); bead(P(i)[0]*0.5, P(i)[1]*0.5, 4) })
      const sideLink = (inner, outer) => {
        const a=P(inner), b=P(outer)
        seg('M '+a[0]+' '+a[1]+' L '+b[0]+' '+b[1])
        bead(a[0]+(b[0]-a[0])*0.55, a[1], 4)
      }
      sideLink(5,4); sideLink(9,8); sideLink(6,7); sideLink(10,11)
      seg('M0 0 L 0 -286 L '+P(1)[0]+' -286 L '+P(1)[0]+' '+P(1)[1])
      seg('M0 0 L 0 -286 L '+P(2)[0]+' -286 L '+P(2)[0]+' '+P(2)[1])
      seg('M '+P(1)[0]+' '+P(1)[1]+' L '+P(0)[0]+' '+P(1)[1]+' L '+P(0)[0]+' '+P(0)[1])
      seg('M '+P(2)[0]+' '+P(2)[1]+' L '+P(3)[0]+' '+P(2)[1]+' L '+P(3)[0]+' '+P(3)[1])
      bead(0,-286,4); bead(P(1)[0],-286,4); bead(P(2)[0],-286,4)
      seg('M0 0 L 0 '+P(13)[1])
      seg('M0 0 L 0 300 L '+P(12)[0]+' 300 L '+P(12)[0]+' '+P(12)[1])
      seg('M0 0 L 0 300 L '+P(14)[0]+' 300 L '+P(14)[0]+' '+P(14)[1])
      bead(0,300,4); bead(P(12)[0],300,4); bead(P(14)[0],300,4)
      entries.forEach((nm, i) => {
        const p = P(i)
        const isOpen = S.cls === nm
        const bigOnes = { 'Воин':1.2, 'Монах':1.2 }
        const kSize = Math.round(116 * (bigOnes[nm] || 1))
        nodes.push(mkNode({ cx:CX, x:p[0], y:p[1], scale:isOpen?1.12:1, opacity:1, color:isOpen?inkHi:ink, knot:kSize,
          img:(classImg(nm)||emblem(i)), label:nm, sub:'', lsize:13.5, dense:true, wrap:true, labelAbove:false, active:isOpen, onClick:() => openClass(nm) }, th))
      })
      nodes.unshift(mkNode({ cx:CX, x:0, y:0, scale:1.05, opacity:1, color:inkHi, knot:176,
        mask:nodeImg(S.section, S.active), label:S.section, sub:sysObj.name, lsize:25, active:true, onClick:() => centreSectionClick() }, th))
    } else {
      const ringOf = (count, idx, radius, squash, phase) => {
        const a = (-90 + phase + idx*(360/count)) * Math.PI/180
        return { x: Math.round(Math.cos(a)*radius), y: Math.round(Math.sin(a)*radius*squash) }
      }
      entries.forEach((nm, i) => {
        let p
        if (n<=8) p = ringOf(n, i, 360, 0.82, 0)
        else {
          const inner = Math.ceil(n/2), outer = n-inner
          if (i<inner) p = ringOf(inner, i, 250, 0.82, 0)
          else p = ringOf(outer, i-inner, 430, 0.84, (360/outer)/2)
        }
        connectors.push(mkLink('M0 0 L '+p.x+' '+p.y, 'section', false, th))
        markers.push(mkMarker(Math.round(p.x*0.5), Math.round(p.y*0.5), 4, false, th))
        nodes.push(mkNode({ cx:CX, x:p.x, y:p.y, scale:1, opacity:1, color:ink, knot:54,
          label:nm, sub:'', lsize:12.5, dense:true, wrap:true, labelAbove:(p.y<0), onClick:null }, th))
      })
      nodes.unshift(mkNode({ cx:CX, x:0, y:0, scale:1.1, opacity:1, color:inkHi, knot:120,
        mask:nodeImg(S.section, S.active), label:S.section, sub:sysObj.name, lsize:23, active:true, onClick:() => centreSectionClick() }, th))
    }
  } else if (sysObj) {
    if (sysObj.id === 'lore') {
      // Lore is arranged as one woven carpet diagram: every subject sits on a
      // single evenly-spaced ring (angle = 360°/N), so adding or removing a
      // subject never leaves a gap or crowds a neighbour. Each route bends
      // once as it nears its node instead of radiating as a straight spoke,
      // so navigation still reads as one continuous ornament.
      const loreRingSections = ['Пантеон', 'Осколки', 'География', 'Фракции', 'Нить Башни Мафраш', 'Гильдии', 'Сказания', 'Узлы', 'Глоссарий', 'Календарь']
      const ringSections = [...new Set([...loreRingSections, ...sysObj.sections])]
      const loreRingRadius = 350
      function loreSpoke(angleDeg) {
        const rad = angleDeg * Math.PI / 180
        const ux = Math.sin(rad), uy = -Math.cos(rad)
        const perp = [uy, -ux]
        const pt = (r, k = 0) => [Math.round(ux * r + perp[0] * k), Math.round(uy * r + perp[1] * k)]
        const pStart = pt(82), p1 = pt(loreRingRadius * .6), p2 = pt(loreRingRadius * .66, 18), p3 = pt(loreRingRadius * .72), pEnd = pt(loreRingRadius)
        const d = `M ${pStart[0]} ${pStart[1]} L ${p1[0]} ${p1[1]} L ${p2[0]} ${p2[1]} L ${p3[0]} ${p3[1]} L ${pEnd[0]} ${pEnd[1]}`
        return { pos: pEnd, d, bends: [p1, p2, p3] }
      }
      const lorePositions = {}
      const loreSpokes = {}
      ringSections.forEach((sec, i) => {
        const spoke = loreSpoke(i * (360 / ringSections.length))
        lorePositions[sec] = spoke.pos
        loreSpokes[sec] = [spoke.d, spoke.bends]
      })

      // Nested octagons, two interlocked squares and angular diagonals build the
      // quiet carpet repeat behind the functional routes.
      const ornamentPaths = [
        'M 0 -328 L 296 -232 L 416 0 L 296 232 L 0 328 L -296 232 L -416 0 L -296 -232 Z',
        'M 0 -328 L 416 0 L 0 328 L -416 0 Z',
        'M -296 -232 L 296 -232 L 296 232 L -296 232 Z',
        'M 0 -268 L 238 -188 L 338 0 L 238 188 L 0 268 L -238 188 L -338 0 L -238 -188 Z',
        'M 0 -220 L 278 0 L 0 220 L -278 0 Z',
        'M -196 -154 L 196 -154 L 196 154 L -196 154 Z',
        'M -472 -104 L -368 -208 L -184 -208 L 0 -392 L 184 -208 L 368 -208 L 472 -104',
        'M -472 104 L -368 208 L -184 208 L 0 392 L 184 208 L 368 208 L 472 104',
      ]
      ornamentPaths.forEach((d, i) => connectors.push(mkLoreLink(d, false, th, i < 3 ? 'lace' : 'ornament')))

      const rotateLorePoint = ([x, y], angle) => {
        const c = Math.cos(angle), s = Math.sin(angle)
        return [Math.round(x*c-y*s), Math.round(x*s+y*c)]
      }
      const petal = [[0,-92],[-58,-154],[0,-244],[58,-154]]
      for (let i=0; i<8; i++) {
        const points = petal.map(point => rotateLorePoint(point, i*Math.PI/4))
        const d = `M ${points[0][0]} ${points[0][1]} ` + points.slice(1).map(([px, py]) => `L ${px} ${py}`).join(' ') + ' Z'
        connectors.push(mkLoreLink(d, false, th, livingHub.value ? 'solar' : i%2?'ornament':'lace'))
      }
      ;[
        [0,-268],[238,-188],[338,0],[238,188],[0,268],[-238,188],[-338,0],[-238,-188],
        [0,-220],[196,-154],[278,0],[196,154],[0,220],[-196,154],[-278,0],[-196,-154],
      ].forEach(([mx, my], i) => markers.push(mkMarker(mx, my, i%4===0?3.4:2.2, false, th)))

      sysObj.sections.forEach((sec) => {
        const [x, y] = lorePositions[sec]
        const [d, bends] = loreSpokes[sec]
        const isOpen = S.section === sec
        const destination = loreRoutes[sec]
        connectors.push(mkLoreLink(d, isOpen, th, 'thread', destination))
        bends.forEach(([bx, by], bi) => markers.push(mkMarker(bx, by, bi === 1 ? 3.2 : 2.5, false, th)))
        nodes.push(mkNode({
          cx:CX, x, y, scale:isOpen?1.14:1, opacity:1, color:isOpen?inkHi:ink,
          knot:70, label:sec, sub:'', lsize:12.5,
          dense:true, wrap:true, active:isOpen,
          frame:'mantra', mask:nodeImg(sec, sysObj.id), to:destination, onClick:() => openSection(sec),
        }, th))
      })

      const outerThread = 'M 0 -328 L 296 -232 L 416 0 L 296 232 L 0 328 L -296 232 L -416 0 L -296 -232 Z'
      if (!livingHub.value) sparks.push(mkSpark(outerThread, 92, '-18s'))
    } else if (sysObj.groups) {
      // ---- knot library. Section knots sit on a ring; every connection is a
      // drafted "circuit-board" branch (the /dnd5e/races look) — right-angle
      // bends, stub ticks and small knot beads — so the design lives in the
      // threads between the nodes. One small, slow spark drifts a faint ring
      // that laces the outer knots together.
      const G = sysObj.groups
      const squash = 0.94
      const Rsec = 432, Rhub = 210
      const P = (r, ang) => [Math.round(Math.cos(ang)*r), Math.round(Math.sin(ang)*r*squash)]

      const flat = []
      G.forEach((g, gi) => g.sections.forEach(sec => flat.push({ sec, gi })))
      const N = flat.length
      flat.forEach((o, i) => { o.ang = (-90 + i*(360/N)) * Math.PI/180 ;[o.x, o.y] = P(Rsec, o.ang) })

      // centre → hub → section, each as a drafted circuit branch.
      G.forEach((g, gi) => {
        const mine = flat.filter(o => o.gi === gi)
        let vx = 0, vy = 0
        mine.forEach(o => { vx += Math.cos(o.ang); vy += Math.sin(o.ang) })
        const hAng = Math.atan2(vy, vx)
        const [hx, hy] = P(Rhub, hAng)
        const hub = knotElbow(0, 0, hx, hy, gi)
        connectors.push(mkLink(hub.d, 'group', false, th))
        connectors.push(mkLink(hub.stub, 'stub', false, th))
        hub.beads.forEach(([bx, by, s]) => markers.push(mkMarker(bx, by, s, false, th)))
        nodes.push(mkNode({ cx:CX, x:hx, y:hy, scale:1, opacity:1, color:inkHi, knot:62,
          label:g.name, sub:'', lsize:17, labelAbove:(hy<0), mask:nodeImg(g.name, sysObj.id), onClick:null }, th))
        mine.forEach((o, si) => {
          const isOpen = S.section === o.sec
          const br = knotElbow(hx, hy, o.x, o.y, si)
          connectors.push(mkLink(br.d, 'section', isOpen, th))
          connectors.push(mkLink(br.stub, 'stub', false, th))
          br.beads.forEach(([bx, by, s]) => markers.push(mkMarker(bx, by, s, false, th)))
          nodes.push(mkNode({ cx:CX, x:o.x, y:o.y, scale:isOpen?1.16:1, opacity:1, color: isOpen?inkHi:ink, knot:78,
            label:o.sec, sub:'', lsize:12.5, dense:true, wrap:true, labelAbove:(o.y<0), active:isOpen, mask:nodeImg(o.sec, sysObj.id), onClick:() => openSection(o.sec) }, th))
        })
      })

      // Faint scalloped ring lacing the outer knots — the single spark's track.
      let ringD = 'M '+flat[0].x+' '+flat[0].y
      for (let i = 1; i <= N; i++) {
        const a = flat[(i-1)%N], b = flat[i%N]
        const mAng = (-90 + (i-0.5)*(360/N)) * Math.PI/180
        const [mx, my] = P(Rsec + 16, mAng)
        ringD += ' Q '+mx+' '+my+' '+b.x+' '+b.y
      }
      ringD += ' Z'
      connectors.unshift(mkLink(ringD, 'web', false, th))
      sparks.push(mkSpark(ringD, 78, '0s'))
    } else {
      const secs = sysObj.sections, pts = layoutPoints(secs.length), Rx = 360, Ry = 312
      secs.forEach((sec, i) => {
        const p = pts[i], x = Math.round(p.x*Rx), y = Math.round(p.y*Ry), isOpen = S.section === sec
        connectors.push(mkLink('M0 0 L '+x+' '+y, 'section', isOpen, th))
        nodes.push(mkNode({ cx:CX, x, y, scale:isOpen?1.22:1, opacity:1, color: isOpen?inkHi:ink, knot:76,
          label:sec, sub:'', lsize:13, dense:secs.length>6, wrap:true, active:isOpen, mask:nodeImg(sec, sysObj.id), onClick:() => openSection(sec) }, th))
      })
    }
    const centreLabel = sysObj.id === 'lore' ? '' : sysObj.name
    const centreSub = sysObj.id === 'lore' ? '' : sysObj.tag
    nodes.unshift(mkNode({ cx:CX, x:0, y:0, scale:1.1, opacity:1, color:inkHi, knot:150,
      img:IMG[sysObj.id], label:centreLabel, sub:centreSub, lsize:25, active:true, hubCenter: livingHub.value, to: livingHub.value ? '/' : undefined, onClick:() => recenter() }, th))
  }

  const showSection = !!S.section && !!sysObj
  const showLoreGuilds = S.active === 'lore' && S.section === 'Гильдии'
  const showLoreCalendar = S.active === 'lore' && S.section === 'Календарь'
  const showLoreHistory = S.active === 'lore' && S.section === 'Нить Башни Мафраш'
  const showLoreGlossary = S.active === 'lore' && S.section === 'Глоссарий'
  const showLorePantheon = S.active === 'lore' && S.section === 'Пантеон'
  const showLoreGeography = S.active === 'lore' && S.section === 'География'
  const showLoreShards = S.active === 'lore' && S.section === 'Осколки'
  const showLoreFactions = S.active === 'lore' && S.section === 'Фракции'
  const showLoreTales = S.active === 'lore' && S.section === 'Сказания'
  const showLoreUzly = S.active === 'lore' && S.section === 'Узлы'
  const cq = (S.cardQuery||'').trim().toLowerCase()
  const sectionEntries = showSection ? entriesFor(S.active, S.section) : []
  const sectionCards = sectionEntries.map(raw => {
    const parts = String(raw).split('|')
    let name, sub='', bon=''
    if (parts.length>=3) { name=parts[0]; sub=parts[1]; bon=parts[2] }
    else { const p2=String(raw).split(' · '); name=p2[0]; bon=p2[1]||'' }
    const badges = bon ? bon.split(',').map(b=>b.trim()).filter(Boolean) : []
    return { name, sub, hasSub:!!sub, badges, hasBadges:badges.length>0, hasTag:!!sub }
  }).filter(c => !cq || c.name.toLowerCase().indexOf(cq)>-1 || (c.sub && c.sub.toLowerCase().indexOf(cq)>-1))

  const idx = []
  SYSTEMS.forEach(s => {
    const secs = s.groups ? s.groups.reduce((a,g)=>a.concat(g.sections),[]) : s.sections
    secs.forEach(sec => idx.push({ label:sec, sys:s.name, sid:s.id }))
  })
  const q = S.query.trim().toLowerCase()
  const results = (q ? idx.filter(r => r.label.toLowerCase().indexOf(q)>-1 || r.sys.toLowerCase().indexOf(q)>-1) : idx).slice(0,8)
    .map(r => ({ label:r.label, sys:r.sys, onClick:() => { Object.assign(state, { view:'system', active:r.sid, section:r.label, overlay:null }) } }))

  const class2024 = S.active === '2024'
    ? DND55E_CLASSES.find(item => item.title === S.cls)
    : null
  const details2024 = class2024 ? (classDetails2024.value?.[class2024.title] || {}) : null
  // Подклассы 2024 публикуются только после отдельной адаптации.
  const archetypes2024 = () => mergeArchetypes2024(details2024?.archetypes)
  const originalClass = S.cls && classDataMap.value?.[S.cls]
  const editionClass = S.active === '2024' ? details2024 : originalClass
  const baseVariant = editionClass?.baseVariants?.[S.baseSource]
  const base = class2024
    ? {
        en: class2024.originalName,
        hd: Number(String(class2024.hitDie).replace(/\D/g, '')) || 8,
        hpFirst: details2024.hpFirst || `${Number(String(class2024.hitDie).replace(/\D/g, '')) || 8} + модификатор Телосложения`,
        hpNext: details2024.hpNext || `1к${Number(String(class2024.hitDie).replace(/\D/g, '')) || 8} + модификатор Телосложения за уровень`,
        save: class2024.saves,
        armor: details2024.armor || '—',
        weapons: details2024.weapons || '—',
        tools: details2024.tools || '—',
        skills: details2024.skills || '—',
        equipment: details2024.equipment || [],
        equipNote: details2024.equipNote || '',
        tableCols: details2024.tableCols || null,
        tableGrid: details2024.tableGrid || null,
        table: details2024.table || null,
        features: details2024.features || [],
        archetypes: archetypes2024(),
        description: {
          title: class2024.title,
          source: class2024.source,
          intro: [class2024.description],
          sections: details2024.sections || []
        }
      }
    : (originalClass || {})
  const cd = baseVariant ? { ...base, ...baseVariant } : base
  const has = !!cd.table
  const classIdx = POOL.classes.indexOf(S.cls)
  const featureLevel = value => {
    const match = String(value || '').match(/\d+/)
    return match ? Number(match[0]) : 999
  }
  const classFeatureItems = items => (items || []).map(item => {
    if (Array.isArray(item)) return { name: item[0], text: item[1] }
    return { ...item, name: item.name, text: item.text, roll: item.roll || null }
  }).filter(item => item.name)
  const classArchetypes = (cd.archetypes || []).map(a => ({
    ...a,
    sourceUrl: `${featureRefBase(S.active)}/class-features?source=${encodeURIComponent(a.source || '')}`,
    features: (a.features || []).map(f => {
      const id = classFeatureId(S.cls, a.id, f.name)
      return {
        ...f,
        archetypeName: a.name,
        id,
        featureUrl: classFeatureUrl(id, S.active),
        rank: featureLevel(f.level),
        hasItems: a.name === 'Школа Клыков' && f.name === 'Импланты' ? false : !!(f.items && f.items.length),
        itemsTitle: f.itemsTitle || '',
        itemsRollTitle: f.itemsRollTitle || '',
        itemsRollMode: f.itemsRollMode || '',
        itemsCollapsed: !!f.itemsCollapsed,
        items: classFeatureItems(f.items)
      }
    }),
    spells: (a.spells || []).map(sp => ({ ...sp, hasHigher: !!sp.higher }))
  }))
  const classArchetypeSources = [...new Set(classArchetypes.map(a => a.source).filter(Boolean))]
  const classSourceFullNames = classArchetypes.reduce((acc, archetype) => {
    if (archetype.source && archetype.sourceFullName) acc[archetype.source] = archetype.sourceFullName
    return acc
  }, {})
  const activeArchetypeSource = S.archetypeSource || 'all'
  const filteredClassArchetypes = classArchetypes.filter(a => activeArchetypeSource === 'all' || a.source === activeArchetypeSource)
  const selectedClassArchetype = classArchetypes.find(a => a.id === S.activeArchetype) || null
  const baseClassFeatures = (cd.features||[]).map((f, order) => {
    const feature = Array.isArray(f)
      ? { name: f[0], src: f[1], lvl: f[2], text: f[3], spellTable: f[4] || [] }
      : { ...f, lvl: f.lvl || f.level, src: f.src || f.source, spellTable: f.spellTable || [] }
    const id = classFeatureId(S.cls, baseVariant ? S.baseSource : '', feature.lvl, feature.name)
    return {
      ...feature,
      id,
      featureUrl: classFeatureUrl(id, S.active),
      order,
      rank: feature.rank || featureLevel(feature.lvl),
      hasSpellTable: !!feature.spellTable.length,
      spellTable: feature.spellTable.map(s => Array.isArray(s) ? { lvl:s[0], spell:s[1] } : s),
      hasItems: !!(feature.items && feature.items.length),
      hasLongItems: !!(feature.items && feature.items.length > 3),
      itemsTitle: feature.itemsTitle || '',
      itemsRollTitle: feature.itemsRollTitle || '',
      itemsRollMode: feature.itemsRollMode || '',
      resourceLink: feature.resourceLink || null,
      resourceLinks: feature.resourceLinks || [],
      itemsCollapsed: !!feature.itemsCollapsed,
      items: classFeatureItems(feature.items)
    }
  })
  const archetypeFeatureEntries = (arch, archetypeOrder = 0) => [
    ...arch.features.map((f, order) => ({
      id: f.id,
      featureUrl: f.featureUrl,
      name: f.name,
      src: arch.source,
      sourceFullName: arch.sourceFullName || '',
      lvl: f.level,
      text: f.text,
      order: 1000 + archetypeOrder * 100 + order,
      rank: f.rank || featureLevel(f.level),
      isArchetype: true,
      archetypeId: arch.id,
      archetypeName: arch.name,
      hasItems: arch.name === 'Школа Клыков' && f.name === 'Импланты' ? false : !!(f.items && f.items.length),
      hasLongItems: arch.name === 'Школа Клыков' && f.name === 'Импланты' ? false : !!(f.items && f.items.length > 3),
      itemsTitle: f.itemsTitle || '',
      itemsRollTitle: f.itemsRollTitle || '',
      itemsRollMode: f.itemsRollMode || '',
      resourceLink: f.resourceLink || null,
      resourceLinks: f.resourceLinks || [],
      itemsCollapsed: !!f.itemsCollapsed,
      items: f.items || []
    })),
    ...((arch.spells && arch.spells.length) ? [{
      id: classFeatureId(S.cls, arch.id, 'Дополнительные заклинания'),
      featureUrl: classFeatureUrl(classFeatureId(S.cls, arch.id, 'Дополнительные заклинания'), S.active),
      name: 'Дополнительные заклинания',
      src: arch.source,
      sourceFullName: arch.sourceFullName || '',
      lvl: arch.level,
      text: 'Вы получаете дополнительные заклинания подкласса. Они считаются для вас заклинаниями барда и вплетаются в магическую традицию выбранной коллегии.',
      order: 1000 + archetypeOrder * 100 + 98,
      rank: featureLevel(arch.level),
      isArchetype: true,
      archetypeId: arch.id,
      archetypeName: arch.name,
      hasSpells: true,
      spells: arch.spells
    }] : [])
  ]
  const allArchetypeFeatures = classArchetypes.flatMap((arch, archetypeOrder) => archetypeFeatureEntries(arch, archetypeOrder))
  const selectedArchetypeFeatures = selectedClassArchetype
    ? allArchetypeFeatures.filter(feature => feature.archetypeId === selectedClassArchetype.id)
    : []
  const cleanTableFeatureName = value => String(value || '')
    .replace(/\s*\([^)]*\)/g, '')
    .trim()
  const tableFeatureKey = value => featureSlug(cleanTableFeatureName(value))
  const linkableTableFeatures = [...baseClassFeatures, ...selectedArchetypeFeatures]
  const tableFeatureByName = new Map()
  const tableFeatureByNameLevel = new Map()
  linkableTableFeatures.forEach(feature => {
    const key = tableFeatureKey(feature.name)
    const rank = featureLevel(feature.lvl)
    if (!key) return
    if (!tableFeatureByName.has(key)) tableFeatureByName.set(key, feature)
    tableFeatureByNameLevel.set(`${key}:${rank}`, feature)
  })
  const tableFeatureLink = (name, level) => {
    const key = tableFeatureKey(name)
    if (!key) return null
    return tableFeatureByNameLevel.get(`${key}:${level}`) || tableFeatureByName.get(key) || null
  }
  const selectedTableFeaturesByLevel = selectedArchetypeFeatures.reduce((acc, feature) => {
    const rank = featureLevel(feature.lvl)
    if (!rank || rank === 999) return acc
    if (!acc.has(rank)) acc.set(rank, [])
    acc.get(rank).push(feature.name)
    return acc
  }, new Map())
  const archetypeTypeForms = selectedClassArchetype?.type ? [
    selectedClassArchetype.type,
    selectedClassArchetype.type.replace(/ия(\s|$)/i, 'ии$1')
  ] : []
  const archetypePlaceholderSlugs = new Set(archetypeTypeForms.map(featureSlug).filter(Boolean))
  const tableFeatureParts = (value, level) => {
    const text = String(value || '')
    const archetypeNames = selectedTableFeaturesByLevel.get(level) || []
    const baseParts = text
      .split(',')
      .map(part => part.trim())
      .filter(Boolean)
      .filter(part => part !== '—')
      .filter(part => !archetypeNames.length || !archetypePlaceholderSlugs.has(featureSlug(part)))
      .map((part, index) => {
        const feature = tableFeatureLink(part, level)
        return {
          key: `base-${level}-${index}-${featureSlug(part)}`,
          text: part,
          featureId: feature?.id || '',
          isArchetype: false
        }
      })
    const archetypeParts = archetypeNames.map((part, index) => ({
      key: `arch-${level}-${index}-${featureSlug(part)}`,
      text: part,
      featureId: tableFeatureLink(part, level)?.id || '',
      isArchetype: true
    }))
    return [...archetypeParts, ...baseParts]
  }
  const classTableRows = (cd.table||[]).map(r => {
    const level = Number(r[0])
    return {
      hasArchetypeFeatures: selectedTableFeaturesByLevel.has(level),
      cells: r.map((v, ci) => {
        const feat = ci===2
        const parts = feat ? tableFeatureParts(v, level) : []
        const hasArchetypeParts = parts.some(part => part.isArchetype)
        return {
          v:String(v),
          parts,
          className: [
            feat ? 'feature' : '',
            hasArchetypeParts ? 'has-archetype-parts' : ''
          ].filter(Boolean).join(' '),
          title: hasArchetypeParts ? `Умения подкласса: ${parts.filter(part => part.isArchetype).map(part => part.text).join(', ')}` : '',
          style:{
            padding: feat ? '9px 10px' : '9px 6px',
            textAlign: feat ? 'left' : 'center',
            fontFamily: feat ? "'Hanken Grotesk',sans-serif" : "'Cormorant Garamond',serif",
            fontSize: feat ? '11.5px' : (ci===0 ? '16px' : '15px'),
            lineHeight: feat ? 1.3 : 1.2,
            color: ci===0 ? 'rgba(var(--theme-accent-strong-rgb),.9)' : 'rgba(var(--theme-text-rgb),.72)',
            borderBottom:'1px solid rgba(var(--theme-contrast-rgb),.05)',
            background: hasArchetypeParts ? 'linear-gradient(90deg, rgba(126,196,184,.105), rgba(var(--theme-surface-rgb),.02))' : (ci===0 ? 'rgba(var(--theme-contrast-rgb),.012)' : 'transparent'),
            boxShadow: hasArchetypeParts ? 'inset 2px 0 0 rgba(126,196,184,.7)' : 'none'
          }
        }
      })
    }
  })
  const classFeatures = [...baseClassFeatures, ...selectedArchetypeFeatures]
    .sort((a, b) => a.rank - b.rank || a.order - b.order)
  const classAllFeatures = [...baseClassFeatures, ...allArchetypeFeatures]
    .sort((a, b) => a.rank - b.rank || a.order - b.order)
  const selectedClassArchetypeDescription = selectedClassArchetype ? {
    name: selectedClassArchetype.name,
    source: selectedClassArchetype.source,
    sourceFullName: selectedClassArchetype.sourceFullName || '',
    type: selectedClassArchetype.type,
    level: selectedClassArchetype.level,
    summary: selectedClassArchetype.summary || '',
    quote: selectedClassArchetype.quote || '',
    hasQuote: !!selectedClassArchetype.quote,
    intro: selectedClassArchetype.intro || [],
    hasIntro: !!(selectedClassArchetype.intro && selectedClassArchetype.intro.length)
  } : null

  return {
    th, ink, inkHi,
    nodes, connectors, markers, embers, sparks,
    sysObj,
    isLoreMap: S.view === 'system' && S.active === 'lore' && !S.section,
    isSystem: S.view !== 'home',
    activeName: sysObj ? sysObj.name : '',
    showGroup: !!(sysObj?.groups && S.group != null),
    groupName: (sysObj?.groups && S.group != null) ? sysObj.groups[S.group].name : '',
    showSectionCrumb: !!S.section,
    showClassCrumb: !!(S.cls && S.section === 'Классы'),

    showFrame: showSection,
    showClassPage: !!(S.cls && S.section === 'Классы'),
    className: S.cls || '',
    classEn: cd.en || '',
    classSub: (sysObj ? sysObj.name : '') + ' · Класс',
    systemPath: S.active === '2024' ? '/dnd55e' : '/dnd5e',
    featureRefPath: `${featureRefBase(S.active)}/class-features`,
    classesPath: S.active === '2024' ? '/dnd55e/classes' : '/dnd5e/classes',
    systemEditionLabel: sysObj ? `${sysObj.name} ${sysObj.tag}` : 'D&D 5e 2014',
    is2024: S.active === '2024',
    classBaseSources: editionClass?.baseVariants ? [editionClass.baseSource, ...Object.keys(editionClass.baseVariants)] : [],
    classBaseSource: baseVariant ? S.baseSource : editionClass?.baseSource,
    classDescription: cd.description || null,
    classEmblemUrl: classImg(S.cls) || emblem(classIdx<0?0:classIdx),
    classHasRules: has,
    classHd: cd.hd || 8, classHpFirst: cd.hpFirst || '', classHpNext: cd.hpNext || '',
    classArmor: cd.armor || '—', classWeapons: cd.weapons || '—', classTools: cd.tools || '—',
    classSaves: cd.save || '—', classSkills: cd.skills || '—',
    classEquip: cd.equipment || [], classEquipNote: cd.equipNote || '', classHasEquip: !!(cd.equipment && cd.equipment.length),
    classTableCols: cd.tableCols || [], classTableRows, classTableGrid: cd.tableGrid || '46px 50px 1fr',
    classFeatures,
    classAllFeatures,
    classArchetypes,
    classFilteredArchetypes: filteredClassArchetypes,
    classArchetypeSources,
    classSourceFullNames,
    classHasArchetypes: classArchetypes.length > 0,
    classSelectedArchetype: selectedClassArchetype,
    classHasSelectedArchetype: !!selectedClassArchetype,
    classSelectedArchetypeDescription: selectedClassArchetypeDescription,
    classActiveArchetypeSource: activeArchetypeSource,
    classInfusions: (cd.infusions||[]).map(f => ({ name:f[0], req:f[1]||'', hasReq:!!f[1], item:f[2], text:f[3] })),
    classHasInfusions: !!(cd.infusions && cd.infusions.length),
    classInvocations: (cd.invocations||[]).map(f => ({ name:f[0], req:f[1]||'', hasReq:!!f[1], text:f[2] })),
    classHasInvocations: !!(cd.invocations && cd.invocations.length),

    showCards: showSection && S.section !== 'Классы' && !showLoreHistory && !showLoreGlossary && !showLorePantheon && !showLoreGeography && !showLoreShards && !showLoreFactions && !showLoreTales && !showLoreUzly && !showLoreCalendar && !showLoreGuilds,
    showLoreGuilds,
    showLoreCalendar,
    showLoreHistory,
    showLoreGlossary,
    showLorePantheon,
    showLoreGeography,
    showLoreShards,
    showLoreFactions,
    showLoreTales,
    showLoreUzly,
    sectionEyebrow: (sysObj ? sysObj.name : '') + ' · Узел узлов',
    sectionTitle: S.section || '',
    sectionCards,
    sectionHasEntries: sectionEntries.length > 0,

    query: S.query, results, noResults: results.length===0,
    bookmarks: S.bookmarks, hasBookmarks: S.bookmarks.length>0, noBookmarks: S.bookmarks.length===0,
    socials:[
      { name:'Telegram', handle:'@tkk', dot:'#5bb8e8' },
      { name:'Boosty',   handle:'/tkk', dot:'#e8915b' },
      { name:'Patreon',  handle:'/tkk', dot:'#e85b5b' },
      { name:'Discord',  handle:'invite', dot:'#8b7be8' },
    ],
    systemList: SYSTEMS.map(s => ({ name:s.name, tag:s.tag, onClick:() => selectSystem(s.id) })),
  }
})

const mobileGroups = computed(() => {
  const system = vm.value.sysObj
  if (!system) return []
  if (system.groups) return system.groups
  return [{ name: 'Разделы', sections: system.sections || [] }]
})

const mobileClassEntries = computed(() => {
  if (!state.active || state.section !== 'Классы') return []
  return entriesFor(state.active, state.section)
    .map(entry => String(entry).split('|')[0].split(' · ')[0])
})

function addBookmark() {
  if (vm.value.sectionTitle && !state.bookmarks.includes(vm.value.sectionTitle)) state.bookmarks.push(vm.value.sectionTitle)
}

// Держим этот await последней строкой setup: он делает setup асинхронным, и все
// lifecycle-хуки (onMounted/onUnmounted выше) должны быть зарегистрированы ДО
// него, иначе потеряют контекст компонента. На прямых маршрутах класса карточка
// рендерится при SSR — дожидаемся данных до первого рендера (нет hydration
// mismatch). На главной/хаб-карте initialClass пуст → await не выполняется, чанк
// classdata (~1 МБ) не грузится.
if (initialClass) await loadClassData()
</script>

<template>
  <div class="tkk" :class="[`theme-${state.theme}`, { 'is-lore-map': vm.isLoreMap, 'living-hub': livingHub, 'home-atlas': homeAtlas, 'atlas-still': !homeAtlas && motionPreference === 'off', 'ds-atlas': !vm.isSystem || state.active === '2024' }]" :style="{ background: vm.th.bg, '--living-scale': fit }">
    <EnoaAtlasBackdrop :home="homeAtlas" :motion="homeAtlas ? 'full' : motionPreference" />
    <EnoaHomeSparks v-if="homeAtlas" :point="sparkTarget" motion="full" />
    <canvas v-if="showLegacyCanvas" ref="canvasEl" class="tkk-canvas" aria-hidden="true" />
    <slot
      v-if="customLore"
      name="lore"
      :pending-route="nextLoreRoute"
      :previous-route="previousLoreRoute"
      :motion="motionPreference"
      :navigate="beginLoreNavigation"
    />
    <div v-if="vm.isLoreMap && !customLore" class="tkk-lore-carpet-bg" aria-hidden="true" />

    <main v-if="!customLore && !vm.showClassPage && !vm.showCards && !vm.showLoreHistory && !vm.showLoreGlossary && !vm.showLorePantheon && !vm.showLoreGeography && !vm.showLoreShards && !vm.showLoreFactions && !vm.showLoreTales && !vm.showLoreUzly && !vm.showLoreCalendar && !vm.showLoreGuilds" class="tkk-mobile" aria-label="Мобильная навигация">
      <header class="tkk-mobile-head">
        <NuxtLink v-if="livingHub" to="/" class="tkk-mobile-back ds-control ds-button" aria-label="Назад к системам"><UiActionIcon name="back" /></NuxtLink>
        <button v-else class="tkk-mobile-back ds-control ds-button" :class="{ placeholder: !vm.isSystem }" type="button" :aria-label="vm.isSystem ? 'Назад к системам' : undefined" :tabindex="vm.isSystem ? 0 : -1" @click="vm.isSystem && goUp()">
          <UiActionIcon name="back" />
        </button>
        <div class="tkk-mobile-brand">
          <span>Threads of the Knot of Knots</span>
          <b>TKK<em>.club</em></b>
        </div>
        <button class="tkk-mobile-search ds-control ds-button" type="button" aria-label="Открыть поиск" :aria-expanded="state.overlay === 'search'" @click="openMobileOverlay('search')">
          <UiActionIcon name="search" />
        </button>
      </header>

      <section v-if="!vm.isSystem" class="tkk-mobile-home">
        <div class="tkk-mobile-intro">
          <img :src="IMG.main" width="116" height="116" alt="">
          <h1>THE KNOT OF KNOTS</h1>
        </div>
        <div class="tkk-mobile-system-list">
          <button v-for="system in SYSTEMS" :key="system.id" type="button" class="tkk-mobile-system ds-control" @click="selectSystem(system.id)">
            <span class="tkk-mobile-system-knot"><img :src="IMG[system.id]" alt=""></span>
            <span class="tkk-mobile-system-copy"><b>{{ homeLabels[system.id] }}</b></span>
            <UiActionIcon name="next" />
          </button>
        </div>
      </section>

      <template v-else>
        <section class="tkk-mobile-system-hero">
          <NuxtLink v-if="livingHub" to="/" class="tkk-mobile-system-orbit" aria-label="Вернуться к системам"><span /><span /><img :src="IMG.lore" alt=""></NuxtLink>
          <button v-else class="tkk-mobile-system-orbit" type="button" aria-label="Вернуться назад" @click="mobileCentralBack">
            <span /><span />
            <img :src="IMG[state.active]" alt="">
          </button>
          <div>
            <span v-if="!vm.isLoreMap" class="tkk-mobile-kicker">{{ state.active === '2024' ? 'Редакция 2024' : 'Активная система' }}</span>
            <h1>{{ vm.activeName }}</h1>
            <p v-if="vm.isLoreMap">Мир Эноа</p>
            <p v-else-if="state.active !== '2024'">{{ vm.sysObj?.tag }} · {{ mobileGroups.reduce((sum, group) => sum + group.sections.length, 0) }} разделов</p>
          </div>
        </section>

        <section v-if="state.section === 'Классы'" class="tkk-mobile-catalogue">
          <div class="tkk-mobile-section-title">
            <button type="button" @click="state.section = null">← Все разделы</button>
            <span>{{ mobileClassEntries.length }} вариантов</span>
          </div>
          <h2>Классы</h2>
          <div class="tkk-mobile-class-grid">
            <button v-for="className in mobileClassEntries" :key="className" type="button" @click="openClass(className)">
              <span><img :src="classImg(className) || emblem(mobileClassEntries.indexOf(className))" alt=""></span>
              <b>{{ className }}</b>
              <small>Открыть класс</small>
            </button>
          </div>
        </section>

        <section v-else class="tkk-mobile-catalogue" :aria-label="vm.isLoreMap ? 'Разделы Lore' : undefined">
          <div v-if="!vm.isLoreMap" class="tkk-mobile-section-title">
            <h2>Путеводитель</h2>
            <span>{{ mobileGroups.length }} группы</span>
          </div>
          <div class="tkk-mobile-groups">
            <section v-for="(group, groupIndex) in mobileGroups" :key="group.name" class="tkk-mobile-group">
              <header v-if="!vm.isLoreMap"><span>0{{ groupIndex + 1 }}</span><h3>{{ group.name }}</h3></header>
              <template v-for="section in group.sections" :key="section">
                <NuxtLink v-if="livingHub && loreRoutes[section]" :to="loreRoutes[section]" no-prefetch class="living-mobile-link ds-control"
                  :data-selected="previousLoreRoute === loreRoutes[section] || undefined"
                  :data-navigating="nextLoreRoute === loreRoutes[section] || undefined"
                  @click="beginLoreNavigation($event, loreRoutes[section])">
                  <span class="tkk-mobile-section-knot"><img :src="nodeImg(section, state.active)" alt=""></span>
                  <b>{{ section }}</b>
                  <UiActionIcon name="next" />
                </NuxtLink>
                <button v-else type="button" class="ds-control" @click="openSection(section)">
                <span class="tkk-mobile-section-knot"><img v-if="nodeImg(section, state.active)" :src="nodeImg(section, state.active)" alt=""></span>
                <b>{{ section }}</b>
                <UiActionIcon name="next" />
                </button>
              </template>
            </section>
          </div>
        </section>
      </template>
    </main>

    <div v-if="route.path === '/dnd55e'" class="tkk-desktop-guide">
      <UiBreadcrumb v-if="vm.isSystem" :items="[{ to: '/', label: 'Системы' }]" current="D&D 2024" />
      <h1>D&D 2024</h1>
      <details>
        <summary class="ds-control ds-button">Список разделов</summary>
        <div class="tkk-desktop-guide-list">
          <section v-for="group in mobileGroups" :key="group.name">
            <h2>{{ group.name }}</h2>
            <button v-for="section in group.sections" :key="section" type="button" class="ds-control" @click="openSection(section)">{{ section }}</button>
          </section>
        </div>
      </details>
    </div>

    <svg v-if="!vm.isLoreMap && !homeAtlas" class="tkk-rings" :style="{ color: vm.th.ring }">
      <g :transform.attr="`translate(${center.x},${center.y})`">
        <g style="animation:ringTurn 240s linear infinite">
          <circle r="318" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="1 13" opacity="0.5" />
          <circle r="210" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="2 22" opacity="0.35" />
        </g>
        <g style="animation:ringTurn 380s linear infinite reverse">
          <circle r="262" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="1 8" opacity="0.4" />
        </g>
      </g>
    </svg>

    <svg v-if="!customLore" class="tkk-conn" aria-hidden="true" focusable="false">
      <g :transform.attr="`translate(${center.x},${center.y}) scale(${fit})`">
        <defs>
          <radialGradient :id="sparkFadeId">
            <stop offset="0%" stop-color="black" />
            <stop offset="68%" stop-color="black" />
            <stop offset="100%" stop-color="white" />
          </radialGradient>
          <mask :id="sparkMaskId" maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="4000" height="4000">
            <rect x="-2000" y="-2000" width="4000" height="4000" fill="white" />
            <circle
              v-for="(node, i) in vm.nodes"
              :key="`spark-mask-${i}`"
              :cx.attr="node.sparkOccluder.x"
              :cy.attr="node.sparkOccluder.y"
              :r.attr="node.sparkOccluder.r"
              :fill="`url(#${sparkFadeId})`"
            />
          </mask>
        </defs>
        <g v-if="!homeAtlas" class="tkk-halo" :class="{ 'tkk-halo-lore': vm.isLoreMap }" aria-hidden="true">
          <rect x="-300" y="-300" width="600" height="600" transform="rotate(45)" />
          <rect x="-436" y="-436" width="872" height="872" transform="rotate(45)" />
        </g>
        <g v-for="(c, i) in vm.connectors" :key="'c'+i" :mask="homeAtlas ? undefined : `url(#${sparkMaskId})`">
          <path v-if="c.hasGlow" :d="c.d" :style="c.glow" />
          <path :d="c.d" :style="c.base" :transform.attr="c.transform" :data-system="c.systemId" :data-thread="livingHub && c.to || undefined" :data-ornament="livingHub && !c.to ? c.kind : undefined" :class="{ 'living-thread-highlight': livingHub && c.to && highlightedLoreRoute === c.to }" />
          <path v-if="homeAtlas && c.echo" :d="c.echo" class="atlas-thread-echo"
            :transform.attr="c.transform" />
          <path v-if="!homeAtlas" :d="c.d" :style="c.flow" />
          <circle v-if="c.hasSpark" :r.attr="c.sparkR" :style="c.sparkStyle">
            <animateMotion :dur="c.sparkDur" :begin="c.sparkBegin" repeatCount="indefinite" :path="c.d" />
          </circle>
        </g>
        <g :mask="`url(#${sparkMaskId})`">
          <path v-for="(m, i) in vm.markers" :key="'m'+i" :d="m.d" :style="m.style" />
          <path v-for="(e, i) in vm.embers" :key="'e'+i" :d="e.d" :style="e.style" />
          <circle v-for="(s, i) in vm.sparks" :key="'s'+i" cx="0" cy="0" :r.attr="s.r" :style="s.style" />
        </g>
      </g>
    </svg>

    <div v-if="!customLore" class="tkk-nodes" :style="{ transform: `scale(${fit})` }">
      <div v-for="(node, i) in vm.nodes" :key="'n'+i" class="tkk-node" :class="{ 'is-interactive': !!node.onClick && !(livingHub && node.to), 'living-node': livingHub && node.to, 'living-center': livingHub && node.hubCenter, 'atlas-node-selected': homeAtlas && node.systemId && selectedThread === node.systemId }" :style="node.boxStyle" :data-system="node.systemId" :role="(pilot || homeAtlas) && node.onClick && !(livingHub && node.to) ? 'button' : undefined"
        :tabindex="(pilot || homeAtlas) && node.onClick && !(livingHub && node.to) ? (state.section ? -1 : 0) : undefined"
        :aria-label="(pilot || homeAtlas) && node.onClick && !(livingHub && node.to) ? node.label : undefined"
        @click="!(livingHub && node.to) && node.onClick?.()"
        @keydown.enter.self="(pilot || homeAtlas) && node.onClick?.()"
        @keydown.space.self="(pilot || homeAtlas) && node.onClick && ($event.preventDefault(), node.onClick())"
      >
        <div v-if="!homeAtlas || state.theme === 'void'" :style="node.discStyle" />
        <div v-if="node.hasMantraFrame" class="tkk-mantra-frame tkk-mantra-frame-outer" :style="node.frameOuterStyle" />
        <div v-if="node.hasFrame" :style="node.frameStyle" />
        <div v-if="node.hasMantraFrame" class="tkk-mantra-frame tkk-mantra-frame-inner" :style="node.frameInnerStyle" />
        <div class="tkk-knot" :style="node.knotStyle">
          <svg v-if="node.noImg" viewBox="-50 -50 100 100" style="width:100%;height:100%;display:block">
            <g fill="none" stroke="currentColor" stroke-width="1.15">
              <ellipse rx="36" ry="15" /><ellipse rx="36" ry="15" transform="rotate(45)" />
              <ellipse rx="36" ry="15" transform="rotate(90)" /><ellipse rx="36" ry="15" transform="rotate(135)" />
              <circle r="6.5" /><circle r="22" stroke-dasharray="1.5 5" opacity="0.6" />
            </g>
          </svg>
        </div>
        <NuxtLink v-if="livingHub && node.to" :to="node.to" no-prefetch class="living-knot-link"
          :data-selected="previousLoreRoute === node.to || undefined"
          :data-navigating="nextLoreRoute === node.to || undefined"
          :aria-label="node.hubCenter ? 'Вернуться к системам' : undefined"
          @pointerenter="hoveredLoreRoute = node.to" @pointerleave="hoveredLoreRoute = null"
          @focus="focusedLoreRoute = node.to" @blur="focusedLoreRoute = null"
          @click="beginLoreNavigation($event, node.to)">
          <span class="living-knot-label">{{ node.hubCenter ? 'Lore' : node.label }}</span>
        </NuxtLink>
        <div v-else :style="node.textStyle">
          <div class="tkk-node-label" :style="node.labelStyle">{{ node.label }}</div>
          <div class="tkk-node-sub" :style="node.subStyle">{{ node.sub }}</div>
        </div>
      </div>
    </div>

    <div v-if="!customLore" class="tkk-wordmark">
      <div class="tkk-wordmark-eyebrow">Threads of the Knot of Knots</div>
      <div class="tkk-wordmark-title">TKK<span style="opacity:.5">.club</span></div>
    </div>

    <nav v-if="livingHub && !customLore" aria-label="Навигационная цепочка" class="tkk-crumb">
      <NuxtLink to="/" class="tkk-crumb-link">Системы</NuxtLink><span aria-hidden="true" class="tkk-crumb-sep">/</span>
      <span aria-current="page" class="tkk-crumb-strong">Lore</span>
    </nav>
    <div v-else-if="!customLore && vm.isSystem && route.path !== '/dnd55e'" class="tkk-crumb">
      <span class="tkk-crumb-link" @click="recenter">Системы</span>
      <span class="tkk-crumb-sep">/</span>
      <span class="tkk-crumb-link tkk-crumb-strong" @click="crumbSystem">{{ vm.activeName }}</span>
      <template v-if="vm.showGroup">
        <span class="tkk-crumb-sep">/</span>
        <span class="tkk-crumb-strong">{{ vm.groupName }}</span>
      </template>
      <template v-if="vm.showSectionCrumb">
        <span class="tkk-crumb-sep">/</span>
        <span class="tkk-crumb-link tkk-crumb-gold" @click="closeClass">{{ state.section }}</span>
      </template>
      <template v-if="vm.showClassCrumb">
        <span class="tkk-crumb-sep">/</span>
        <span class="tkk-crumb-gold">{{ state.cls }}</span>
      </template>
      <span class="tkk-crumb-exit" @click="goUp">← выйти</span>
    </div>

    <div v-if="vm.showFrame && !customLore" class="tkk-ornate-frame" :style="{ '--tint': vm.th.glow }">
      <div class="tkk-ornate-frame-inner" />
      <svg width="74" height="74" viewBox="0 0 74 74" class="corner corner-tl"><g fill="none" :stroke="vm.th.glow+'0.5)'" stroke-width="1.1"><path d="M2 66 L2 2 L66 2"/><path d="M11 66 L11 11 L66 11"/><path d="M22 38 L22 22 L38 22 L38 30 L30 30 L30 27"/></g></svg>
      <svg width="74" height="74" viewBox="0 0 74 74" class="corner corner-tr"><g fill="none" :stroke="vm.th.glow+'0.5)'" stroke-width="1.1"><path d="M2 66 L2 2 L66 2"/><path d="M11 66 L11 11 L66 11"/><path d="M22 38 L22 22 L38 22 L38 30 L30 30 L30 27"/></g></svg>
      <svg width="74" height="74" viewBox="0 0 74 74" class="corner corner-br"><g fill="none" :stroke="vm.th.glow+'0.5)'" stroke-width="1.1"><path d="M2 66 L2 2 L66 2"/><path d="M11 66 L11 11 L66 11"/><path d="M22 38 L22 22 L38 22 L38 30 L30 30 L30 27"/></g></svg>
      <svg width="74" height="74" viewBox="0 0 74 74" class="corner corner-bl"><g fill="none" :stroke="vm.th.glow+'0.5)'" stroke-width="1.1"><path d="M2 66 L2 2 L66 2"/><path d="M11 66 L11 11 L66 11"/><path d="M22 38 L22 22 L38 22 L38 30 L30 30 L30 27"/></g></svg>
    </div>

    <div class="tkk-sidebar">
      <NuxtLink v-if="livingHub" to="/" class="tkk-sidebar-btn tkk-sidebar-main ds-control" aria-label="Главная"><UiActionIcon name="home" /></NuxtLink>
      <button v-else type="button" class="tkk-sidebar-btn tkk-sidebar-main ds-control" title="Главная" aria-label="Главная" @click="mobileHome">
        <UiActionIcon name="home" />
      </button>
      <button type="button" class="tkk-sidebar-btn ds-control" title="Поиск" aria-label="Поиск" :aria-expanded="state.overlay === 'search'" @click="toggleOverlay('search')">
        <UiActionIcon name="search" />
      </button>
      <button type="button" class="tkk-sidebar-btn ds-control" title="Закладки" aria-label="Закладки" :aria-expanded="state.overlay === 'bookmarks'" @click="toggleOverlay('bookmarks')">
        <UiActionIcon name="bookmark" />
      </button>
      <button type="button" class="tkk-sidebar-btn ds-control" title="Сообщество" aria-label="Сообщество" :aria-expanded="state.overlay === 'social'" @click="toggleOverlay('social')">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="6" cy="12" r="2.4"/><circle cx="18" cy="6" r="2.4"/><circle cx="18" cy="18" r="2.4"/><line x1="8.1" y1="10.9" x2="15.9" y2="7.1"/><line x1="8.1" y1="13.1" x2="15.9" y2="16.9"/></svg>
      </button>
      <button type="button" class="tkk-sidebar-btn ds-control" title="Тема" aria-label="Оформление" :aria-expanded="state.overlay === 'theme'" @click="toggleOverlay('theme')">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 12.7A8.2 8.2 0 1 1 11.3 3a6.4 6.4 0 0 0 9.7 9.7z"/></svg>
      </button>
      <button type="button" class="tkk-sidebar-btn ds-control" title="Системы" aria-label="Системы" :aria-expanded="state.overlay === 'systems'" @click="toggleOverlay('systems')">
        <UiActionIcon name="systems" />
      </button>
      <div style="flex:1" />
      <button type="button" class="tkk-sidebar-btn ds-control" title="Авторизация" aria-label="Авторизация" :aria-expanded="state.overlay === 'auth'" @click="toggleOverlay('auth')">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="8.5" r="3.6"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>
      </button>
    </div>

    <UiMobileNav :current="mobileNavCurrent" :home-link="livingHub" @select="selectMobileNav" />

    <div v-if="mobileMoreOpen" class="tkk-mobile-more-backdrop" @click="mobileMoreOpen = false">
      <section class="tkk-mobile-more" aria-label="Дополнительные действия" @click.stop>
        <header><span>Ещё</span><button type="button" aria-label="Закрыть" @click="mobileMoreOpen = false">×</button></header>
        <button type="button" @click="openMobileOverlay('social')"><span class="tkk-mobile-more-icon">⌘</span><b>Сообщество</b><small>Наши площадки и соцсети</small></button>
        <button type="button" @click="openMobileOverlay('theme')"><span class="tkk-mobile-more-icon">◐</span><b>Оформление</b><small>Выбрать тему сайта</small></button>
        <button type="button" @click="openMobileOverlay('auth')"><span class="tkk-mobile-more-icon">♙</span><b>Профиль</b><small>Войти или создать аккаунт</small></button>
      </section>
    </div>

    <LazyClassPage v-if="vm.showClassPage" :vm="vm" :state="state" @up="closeClass" />
    <LazyLoreHistoryPage v-if="vm.showLoreHistory" @up="closeLoreHistory" />
    <LazyLoreGuildsPage v-if="vm.showLoreGuilds" :theme="vm.th" @up="closeLoreHistory" />
    <LazyLoreCalendarPage v-if="vm.showLoreCalendar" :theme="vm.th" @up="closeLoreHistory" />
    <LazyLoreGlossaryPage v-if="vm.showLoreGlossary" :theme="vm.th" @up="closeLoreHistory" />
    <LazyLorePantheonPage v-if="vm.showLorePantheon" :theme="vm.th" @up="closeLoreHistory" />
    <LazyLoreGeographyPage v-if="vm.showLoreGeography" :theme="vm.th" @up="closeLoreHistory" />
    <LazyLoreShardsPage v-if="vm.showLoreShards" :theme="vm.th" @up="closeLoreHistory" />
    <LazyLoreFactionsPage v-if="vm.showLoreFactions" :theme="vm.th" @up="closeLoreHistory" />
    <LazyLoreTalesPage v-if="vm.showLoreTales" :theme="vm.th" @up="closeLoreHistory" />
    <LazyLoreUzlyPage v-if="vm.showLoreUzly" :theme="vm.th" @up="closeLoreHistory" />
    <SectionCards v-if="vm.showCards" :vm="vm" @up="goUp" @add-bookmark="addBookmark" v-model:query="state.cardQuery" />

    <HubOverlays :vm="vm" :state="state" :pilot="pilot" :living-hub="livingHub" v-model:motion="motionPreference" @close="closeOverlay" @stop="stopClick" />
  </div>
</template>

<style>
@keyframes knotSpin{to{transform:rotate(360deg)}}
@keyframes threadFlow{to{stroke-dashoffset:-220}}
@keyframes threadBead{to{stroke-dashoffset:-522}}
@keyframes ringTurn{to{transform:rotate(360deg)}}
@keyframes knotTwinkle{0%,100%{opacity:.72;filter:brightness(.92)}50%{opacity:1;filter:brightness(1.34)}}
@keyframes linePulse{0%,100%{opacity:.45}50%{opacity:1}}
@keyframes emberFlare{0%{opacity:.08;filter:none}5%{opacity:1;filter:drop-shadow(0 0 6px rgba(246,208,126,.95))}26%{opacity:.08;filter:none}100%{opacity:.08;filter:none}}
@keyframes sparkRun{from{offset-distance:0%}to{offset-distance:100%}}
@keyframes riseIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
@keyframes popIn{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}
@keyframes madnessDrift{
  0%{transform:translate3d(-1.5%,-1%,0) scale(1);opacity:.7}
  50%{transform:translate3d(1.5%,1.2%,0) scale(1.045);opacity:.92}
  100%{transform:translate3d(-.5%,2%,0) scale(1.02);opacity:.76}
}

.tkk{position:fixed;inset:0;overflow:hidden;font-family:'Hanken Grotesk',sans-serif;color:rgba(var(--theme-text-rgb),.92);transition:background .8s ease}
.tkk.theme-madness::before,.tkk.theme-madness::after{content:'';position:absolute;inset:-10%;z-index:0;pointer-events:none}
.tkk.theme-madness::before{
  background:
    radial-gradient(ellipse 24% 20% at 18% 20%,rgba(218,177,255,.17),rgba(169,104,244,.065) 42%,transparent 72%),
    radial-gradient(ellipse 30% 23% at 82% 27%,rgba(113,111,239,.17),rgba(67,61,164,.055) 48%,transparent 74%),
    radial-gradient(ellipse 27% 22% at 64% 78%,rgba(190,117,255,.11),rgba(121,71,190,.035) 50%,transparent 76%);
  filter:blur(18px);
  animation:madnessDrift 26s ease-in-out infinite alternate;
}
.tkk.theme-madness::after{
  inset:0;
  background:
    linear-gradient(118deg,transparent 0 28%,rgba(211,183,255,.022) 28.08%,transparent 28.36% 66%,rgba(111,111,228,.028) 66.08%,transparent 66.42%),
    radial-gradient(ellipse 72% 54% at 50% 46%,transparent 42%,rgba(4,2,10,.22) 100%);
}
.tkk.theme-madness .tkk-sidebar{border-right-color:rgba(215,187,255,.1);background:linear-gradient(180deg,rgba(30,20,50,.72),rgba(12,8,22,.62));box-shadow:10px 0 42px rgba(4,2,10,.16)}
.tkk.theme-madness .tkk-sidebar-btn:hover{color:rgba(235,221,255,.98);background:linear-gradient(135deg,rgba(174,116,255,.14),rgba(90,89,211,.1));box-shadow:0 0 18px rgba(160,105,238,.09)}
.tkk.home-atlas::before, .tkk.home-atlas::after { content: none; }
.home-atlas .tkk-wordmark { top: 18px; display: flex; flex-direction: column-reverse; gap: 7px; }
.home-atlas .tkk-wordmark-title { margin: 0; font-size: 31px; font-weight: 600; letter-spacing: .09em; }
.home-atlas .tkk-wordmark-title span { opacity: 1 !important; }
.home-atlas .tkk-wordmark-eyebrow { font-size: 8px; letter-spacing: .2em; }
.home-atlas {
  --atlas-symbol: #dce4ef;
  --atlas-copy: #f1ebdf;
  --atlas-thread: #75879e;
  --atlas-thread-width: 1.1px;
  --atlas-orbit: #78889e;
}
.home-atlas.theme-shamas {
  --atlas-plate: #352921;
  --atlas-symbol: #f1cd9c;
  --atlas-copy: #fff1db;
  --atlas-thread: #c5976d;
  --atlas-thread-width: 2.5px;
  --atlas-thread-shadow: 1px 1px 0 #1d130d;
  --atlas-orbit: #b98d63;
}
.home-atlas.theme-manu {
  --atlas-plate: #596976;
  --atlas-symbol: #e6eef7;
  --atlas-copy: #f6f7f8;
  --atlas-thread: #b7c5d4;
  --atlas-thread-width: 1.5px;
  --atlas-orbit: #bccbd7;
}
.home-atlas.theme-madness {
  --atlas-symbol: #ecd7f4;
  --atlas-copy: #fae1d2;
  --atlas-thread: #b478a5;
  --atlas-thread-width: 1.25px;
  --atlas-orbit: #bc87c0;
}
.home-atlas .tkk-knot::before {
  position: absolute;
  inset: 0;
  content: '';
  background: var(--atlas-symbol);
  mask: var(--atlas-sigil) center / contain no-repeat;
}
.home-atlas .atlas-node-selected .tkk-knot::before { background: var(--theme-accent-strong); }
.home-atlas :is(.tkk-node-label, .tkk-node-sub) { color: var(--atlas-copy) !important; }
.home-atlas :is(.tkk-node-label, .tkk-node-sub):not(:empty) {
  padding-inline: 3px;
  background: var(--atlas-plate, transparent);
}
.home-atlas.theme-madness .tkk-conn path[data-system] {
  filter: drop-shadow(1px 0 0 #ab715e);
}
.home-atlas .tkk-conn path[data-system] {
  stroke: var(--atlas-thread) !important;
  stroke-width: var(--atlas-thread-width) !important;
  filter: drop-shadow(var(--atlas-thread-shadow, 0 0 0 transparent));
  vector-effect: non-scaling-stroke;
}
@media (max-width: 760px) {
  .home-atlas .tkk-wordmark { display: none; }
}
.home-atlas .tkk-nodes { animation: atlas-appear .75s ease-out both; }
.home-atlas .tkk-node[tabindex]:focus-visible .tkk-knot { outline: 2px solid var(--theme-focus); outline-offset: 3px; border-radius: 12px; }
.home-atlas:where(:not(.theme-void)) :where(.tkk-conn) [data-system] {
  stroke: rgba(var(--theme-accent-strong-rgb), .59) !important;
  stroke-width: 1.35px !important;
}
.home-atlas:not(.theme-void) .tkk-wordmark-eyebrow {
  color: rgba(var(--theme-text-rgb), .76);
}
.atlas-thread-echo {
  fill: none;
  stroke: var(--atlas-thread);
  stroke-width: 1.1px;
  opacity: .78;
  vector-effect: non-scaling-stroke;
}
.home-atlas.theme-shamas .atlas-thread-echo { stroke: #ddb386; }
.home-atlas.theme-manu .atlas-thread-echo { opacity: .58; }
.home-atlas.theme-madness .atlas-thread-echo { stroke: #ad796f; }
.home-atlas .atlas-node-selected .tkk-knot { animation: atlas-resonance .46s ease-out both !important; }
.atlas-still .tkk-nodes, .atlas-still .tkk-rings g, .atlas-still .tkk-conn path, .atlas-still .tkk-knot { animation: none !important; }
@keyframes atlas-appear { from { opacity: 0; } to { opacity: 1; } }
@keyframes atlas-resonance {
  60%, 100% { filter: brightness(1.65) drop-shadow(0 0 13px var(--theme-accent)); }
}
@media (prefers-reduced-motion: reduce) {
  .home-atlas .tkk-nodes, .home-atlas .tkk-rings g, .home-atlas .tkk-conn path, .home-atlas .tkk-knot, .tkk.theme-madness::before { animation: none !important; }
}
.tkk-canvas{position:absolute;inset:0;width:100%;height:100%;z-index:1}
.tkk-lore-carpet-bg{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:.72;background:linear-gradient(45deg,transparent 49.85%,rgba(var(--theme-accent-rgb),.026) 49.94% 50.06%,transparent 50.15%) 0 0/184px 184px,linear-gradient(135deg,transparent 49.85%,rgba(var(--theme-contrast-rgb),.021) 49.94% 50.06%,transparent 50.15%) 0 0/184px 184px,radial-gradient(circle,rgba(var(--theme-accent-rgb),.16) 0 1px,transparent 1.5px) 0 0/92px 92px;-webkit-mask-image:radial-gradient(ellipse 72% 82% at 52% 50%,#000 18%,rgba(0,0,0,.72) 58%,transparent 92%);mask-image:radial-gradient(ellipse 72% 82% at 52% 50%,#000 18%,rgba(0,0,0,.72) 58%,transparent 92%)}
.tkk-rings{position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none}
.tkk-conn{position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none;overflow:visible}
.tkk-halo rect{fill:none;stroke:rgba(var(--theme-accent-rgb),.14);stroke-width:1}
.tkk-halo rect:first-child{stroke:rgba(var(--theme-accent-rgb),.22)}
.tkk-halo-lore rect{stroke:rgba(var(--theme-accent-rgb),.11);stroke-width:.7}
.tkk-halo-lore rect:first-child{stroke:rgba(var(--theme-accent-rgb),.18)}
.tkk.is-lore-map .tkk-knot{filter:drop-shadow(0 0 5px rgba(var(--theme-accent-rgb),.16))!important}
.tkk.is-lore-map .tkk-node.is-interactive:hover .tkk-knot{transform:translate(-50%,-50%) scale(1.12)!important;filter:drop-shadow(0 0 11px rgba(var(--theme-accent-rgb),.34))!important}
.tkk.is-lore-map .tkk-mantra-frame{transition:transform .5s ease,border-color .35s,opacity .35s}
.tkk.is-lore-map .tkk-node.is-interactive:hover .tkk-mantra-frame-outer{transform:translate(-50%,-50%) rotate(45deg) scale(1.04)!important;border-color:rgba(var(--theme-accent-strong-rgb),.34)!important}
.tkk.is-lore-map .tkk-node.is-interactive:hover .tkk-mantra-frame-inner{transform:translate(-50%,-50%) rotate(45deg) scale(.94)!important;border-color:rgba(var(--theme-accent-strong-rgb),.5)!important}
.tkk-nodes{position:absolute;inset:0;z-index:4;pointer-events:none;transform-origin:calc(50% + 34px) 50%}
.tkk-node{cursor:default}
.tkk-node.is-interactive .tkk-knot:hover{transform:translate(-50%,-50%) scale(1.2) !important}
.tkk-wordmark{position:absolute;top:24px;left:92px;z-index:30;pointer-events:none}
.tkk-wordmark-eyebrow{font-family:'Hanken Grotesk';font-size:9.5px;letter-spacing:.42em;text-transform:uppercase;color:rgba(var(--theme-text-rgb),.42)}
.tkk-wordmark-title{font-family:'Cormorant Garamond',serif;font-size:21px;letter-spacing:.32em;color:rgba(var(--theme-heading-rgb),.92);margin-top:3px}
.tkk-crumb{position:absolute;top:26px;right:34px;z-index:30;display:flex;align-items:center;gap:9px;animation:riseIn .5s ease both}
.tkk-crumb-sep{font-size:11px;color:rgba(var(--theme-text-rgb),.28)}
.tkk-crumb-link{cursor:pointer}
.tkk-crumb-link:not(.tkk-crumb-strong):not(.tkk-crumb-gold){font-family:'Hanken Grotesk';font-size:10px;letter-spacing:.34em;text-transform:uppercase;color:rgba(var(--theme-text-rgb),.4)}
.tkk-crumb-strong{font-family:'Cormorant Garamond',serif;font-size:18px;letter-spacing:.12em;color:rgba(var(--theme-heading-rgb),.92)}
.tkk-crumb-gold{font-family:'Cormorant Garamond',serif;font-size:18px;letter-spacing:.12em;color:rgba(var(--theme-accent-strong-rgb),.95);cursor:pointer}
.tkk-crumb-exit{margin-left:6px;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:rgba(var(--theme-text-rgb),.5);border:1px solid rgba(var(--theme-contrast-rgb),.14);border-radius:20px;padding:5px 11px;cursor:pointer}
.tkk-crumb-exit:hover{background:rgba(var(--theme-contrast-rgb),.05);color:rgba(var(--theme-heading-rgb),.95)}
@media (max-width:700px){
  .tkk-wordmark{display:none}
  .tkk-crumb{
    top:22px;
    right:12px;
    left:84px;
    justify-content:flex-end;
    gap:5px;
  }
  .tkk-crumb > .tkk-crumb-link:first-child,
  .tkk-crumb > .tkk-crumb-link:first-child + .tkk-crumb-sep{display:none}
  .tkk-crumb-strong,
  .tkk-crumb-gold{font-size:13px;letter-spacing:.08em}
  .tkk-crumb-exit{margin-left:3px;padding:4px 7px;font-size:8px;letter-spacing:.12em}
}

.tkk-ornate-frame{position:absolute;top:18px;right:18px;bottom:18px;left:86px;z-index:60;pointer-events:none;border:1px solid var(--tint, rgba(176,188,232,.22));border-radius:3px}
.tkk-ornate-frame-inner{position:absolute;inset:7px;border:1px solid rgba(176,188,232,.1);border-radius:2px}
.tkk-ornate-frame .corner{position:absolute}
.corner-tl{left:-3px;top:-3px}
.corner-tr{right:-3px;top:-3px;transform:rotate(90deg)}
.corner-br{right:-3px;bottom:-3px;transform:rotate(180deg)}
.corner-bl{left:-3px;bottom:-3px;transform:rotate(270deg)}

.tkk-sidebar{position:absolute;top:0;left:0;bottom:0;width:68px;z-index:50;display:flex;flex-direction:column;align-items:center;padding:16px 0;gap:4px;border-right:1px solid rgba(var(--theme-contrast-rgb),.06);background:rgba(var(--theme-surface-rgb),.5);backdrop-filter:blur(10px)}
.tkk-sidebar-btn{width:44px;height:44px;display:flex;align-items:center;justify-content:center;color:rgba(var(--theme-text-rgb),.55);cursor:pointer;border-radius:11px;transition:all .25s}
.tkk-sidebar-btn:hover{color:rgba(var(--theme-heading-rgb),.95);background:rgba(var(--theme-contrast-rgb),.05)}
.tkk-sidebar-main{margin-bottom:6px;color:rgba(var(--theme-heading-rgb),.85)}
.tkk-mobile,.tkk-mobile-more-backdrop{display:none}

@media (max-width:760px){
  .tkk{overflow:hidden}
  .tkk-canvas,.tkk-rings,.tkk-conn,.tkk-nodes,.tkk-wordmark,.tkk-crumb,.tkk-ornate-frame,.tkk-sidebar{display:none}
  .tkk-mobile{position:absolute;inset:0;z-index:20;display:block;overflow-x:hidden;overflow-y:auto;padding:0 16px calc(92px + env(safe-area-inset-bottom));scrollbar-width:none;background:linear-gradient(180deg,rgba(var(--theme-surface-rgb),.08),transparent 28%)}
  .tkk-mobile::-webkit-scrollbar{display:none}
  .tkk-mobile::before{content:'';position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(circle at 50% 18%,rgba(var(--theme-accent-rgb),.1),transparent 34%)}
  .tkk-mobile button{font:inherit;color:inherit}
  .tkk-mobile-head{position:sticky;top:0;z-index:5;display:grid;grid-template-columns:44px 1fr 44px;align-items:center;min-height:68px;margin:0 -16px;padding:env(safe-area-inset-top) 12px 0;background:linear-gradient(180deg,rgba(var(--theme-surface-rgb),.96) 65%,rgba(var(--theme-surface-rgb),0));backdrop-filter:blur(14px)}
  .tkk-mobile-back,.tkk-mobile-search{display:grid;width:42px;height:42px;place-items:center;border:1px solid rgba(var(--theme-contrast-rgb),.08);border-radius:50%;background:rgba(var(--theme-contrast-rgb),.025)}
  .tkk-mobile-back.placeholder{visibility:hidden;pointer-events:none}
  .tkk-mobile-back svg,.tkk-mobile-search svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
  .tkk-mobile-brand{display:flex;min-width:0;flex-direction:column;align-items:center;gap:1px}
  .tkk-mobile-brand span,.tkk-mobile-kicker{font-size:8px;letter-spacing:.3em;text-transform:uppercase;color:rgba(var(--theme-text-rgb),.46)}
  .tkk-mobile-brand b{font-family:'Cormorant Garamond',serif;font-size:19px;font-weight:500;letter-spacing:.22em;color:rgba(var(--theme-heading-rgb),.94)}
  .tkk-mobile-brand em{font-style:normal;opacity:.46}
  .tkk-mobile-home{padding:24px 0 68px}
  .tkk-mobile-intro{display:flex;flex-direction:column;align-items:center;text-align:center}
  .tkk-mobile-intro img{width:106px;height:106px;margin:4px 0 8px;object-fit:contain;filter:drop-shadow(0 0 20px rgba(var(--theme-accent-rgb),.18))}
  .tkk-mobile-intro h1,.tkk-mobile-system-hero h1{margin:0;font-family:'Cormorant Garamond',serif;font-size:34px;font-weight:500;letter-spacing:.05em;color:rgba(var(--theme-heading-rgb),.97)}
  .tkk-mobile-system-list{display:grid;gap:10px;margin-top:24px}
  .tkk-mobile-system{display:grid;grid-template-columns:62px 1fr 22px;align-items:center;width:100%;min-height:76px;padding:7px 14px 7px 8px;text-align:left;border:1px solid rgba(var(--theme-contrast-rgb),.085);border-radius:16px;background:linear-gradient(110deg,rgba(var(--theme-contrast-rgb),.048),rgba(var(--theme-contrast-rgb),.015));box-shadow:inset 0 1px rgba(var(--theme-contrast-rgb),.035)}
  .tkk-mobile-system:active,.tkk-mobile-group>button:active,.tkk-mobile-class-grid button:active{transform:scale(.985);background:rgba(var(--theme-accent-rgb),.09)}
  .tkk-mobile-system-knot{display:grid;width:58px;height:58px;place-items:center;background:radial-gradient(circle,rgba(var(--theme-accent-rgb),.08),transparent 70%)}
  .tkk-mobile-system-knot img{width:52px;height:52px;object-fit:contain}
  .tkk-mobile-system-copy{display:flex;min-width:0;flex-direction:column;gap:3px;padding-left:5px}
  .tkk-mobile-system-copy b{font-family:'Cormorant Garamond',serif;font-size:21px;font-weight:500;letter-spacing:.06em;color:rgba(var(--theme-heading-rgb),.95)}
  .tkk-mobile-system-copy small{font-size:9px;letter-spacing:.16em;text-transform:uppercase;color:rgba(var(--theme-text-rgb),.38)}
  .tkk-mobile-system>svg,.tkk-mobile-group>button>svg{width:18px;height:18px;fill:none;stroke:rgba(var(--theme-text-rgb),.45);stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
  .tkk-mobile-system-hero{position:relative;display:grid;grid-template-columns:112px 1fr;align-items:center;min-height:150px;margin:6px 0 16px;padding:10px 7px 10px 1px;border-bottom:1px solid rgba(var(--theme-contrast-rgb),.07)}
  .tkk-mobile-system-orbit{position:relative;display:grid;width:102px;height:102px;place-items:center;border:0;border-radius:18px;background:transparent;color:inherit;cursor:pointer;transition:transform .18s ease,background .18s ease}
  .tkk-mobile-system-orbit:active{transform:scale(.94);background:rgba(var(--theme-accent-rgb),.07)}
  .tkk-mobile-system-orbit span{position:absolute;inset:8px;border:1px solid rgba(var(--theme-accent-rgb),.18);transform:rotate(45deg)}
  .tkk-mobile-system-orbit span:nth-child(2){inset:18px;border-style:dotted;transform:rotate(18deg)}
  .tkk-mobile-system-orbit img{width:76px;height:76px;object-fit:contain;filter:drop-shadow(0 0 14px rgba(var(--theme-accent-rgb),.22))}
  .tkk-mobile-system-hero h1{font-size:31px;margin-top:4px}
  .tkk-mobile-system-hero p{margin:4px 0 0;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:rgba(var(--theme-text-rgb),.4)}
  .tkk-mobile-catalogue{padding-bottom:12px}
  .tkk-mobile-section-title{display:flex;align-items:center;justify-content:space-between;margin:2px 2px 12px}
  .tkk-mobile-section-title h2,.tkk-mobile-catalogue>h2{margin:0;font-family:'Cormorant Garamond',serif;font-size:25px;font-weight:500;letter-spacing:.05em;color:rgba(var(--theme-heading-rgb),.94)}
  .tkk-mobile-section-title>span{font-size:9px;letter-spacing:.16em;text-transform:uppercase;color:rgba(var(--theme-text-rgb),.36)}
  .tkk-mobile-section-title>button{padding:8px 0;border:0;background:none;font-size:10px;letter-spacing:.13em;text-transform:uppercase;color:rgba(var(--theme-text-rgb),.55)}
  .tkk-mobile-catalogue>h2{margin:0 2px 12px;font-size:30px}
  .tkk-mobile-groups{display:grid;gap:12px}
  .tkk-mobile-group{overflow:hidden;border:1px solid rgba(var(--theme-contrast-rgb),.08);border-radius:16px;background:rgba(var(--theme-surface-rgb),.22)}
  .tkk-mobile-group>header{display:flex;align-items:center;gap:10px;padding:13px 15px 9px}
  .tkk-mobile-group>header span{font-family:'Cormorant Garamond',serif;font-size:12px;color:rgba(var(--theme-accent-strong-rgb),.68)}
  .tkk-mobile-group h3{margin:0;font-size:9px;font-weight:500;letter-spacing:.22em;text-transform:uppercase;color:rgba(var(--theme-text-rgb),.46)}
  .tkk-mobile-group>button{display:grid;grid-template-columns:40px 1fr 20px;align-items:center;width:100%;min-height:58px;padding:6px 14px 6px 10px;text-align:left;border:0;border-top:1px solid rgba(var(--theme-contrast-rgb),.055);background:transparent;transition:transform .15s,background .15s}
  .tkk-mobile-section-knot{display:grid;width:38px;height:38px;place-items:center;background:radial-gradient(circle,rgba(var(--theme-accent-rgb),.08),transparent 72%)}
  .tkk-mobile-section-knot::before{content:'◇';font-family:'Cormorant Garamond',serif;font-size:18px;color:rgba(var(--theme-accent-rgb),.45)}
  .tkk-mobile-section-knot:has(img)::before{display:none}
  .tkk-mobile-section-knot img{width:34px;height:34px;object-fit:contain;filter:drop-shadow(0 0 7px rgba(var(--theme-accent-rgb),.12))}
  .tkk-mobile-group>button b{padding:0 9px;font-family:'Cormorant Garamond',serif;font-size:17px;font-weight:500;line-height:1.08;color:rgba(var(--theme-heading-rgb),.86)}
  .tkk-mobile-class-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
  .tkk-mobile-class-grid button{display:flex;min-height:156px;flex-direction:column;align-items:center;justify-content:center;padding:10px 6px;border:1px solid rgba(var(--theme-contrast-rgb),.08);border-radius:15px;background:linear-gradient(145deg,rgba(var(--theme-contrast-rgb),.045),rgba(var(--theme-contrast-rgb),.012));transition:transform .15s,background .15s}
  .tkk-mobile-class-grid button>span{display:grid;width:82px;height:82px;place-items:center;background:radial-gradient(circle,rgba(var(--theme-accent-rgb),.1),transparent 70%)}
  .tkk-mobile-class-grid img{width:76px;height:76px;object-fit:contain}
  .tkk-mobile-class-grid b{font-family:'Cormorant Garamond',serif;font-size:18px;font-weight:500;color:rgba(var(--theme-heading-rgb),.92)}
  .tkk-mobile-class-grid small{margin-top:3px;font-size:8px;letter-spacing:.14em;text-transform:uppercase;color:rgba(var(--theme-text-rgb),.36)}

  .tkk-mobile-more-backdrop{position:fixed;inset:0;z-index:130;display:flex;align-items:flex-end;padding:12px 12px calc(86px + env(safe-area-inset-bottom));background:rgba(0,0,0,.46);backdrop-filter:blur(5px)}
  .tkk-mobile-more{width:100%;padding:8px;border:1px solid rgba(var(--theme-contrast-rgb),.1);border-radius:21px;background:rgba(var(--theme-surface-rgb),.97);box-shadow:0 20px 60px rgba(0,0,0,.5);animation:popIn .2s ease both}
  .tkk-mobile-more header{display:flex;align-items:center;justify-content:space-between;padding:4px 8px 8px 12px;font-family:'Cormorant Garamond',serif;font-size:22px;color:rgba(var(--theme-heading-rgb),.95)}
  .tkk-mobile-more header button{width:34px;height:34px;border:0;border-radius:50%;background:rgba(var(--theme-contrast-rgb),.055);font-size:21px;color:rgba(var(--theme-text-rgb),.56)}
  .tkk-mobile-more>button{display:grid;grid-template-columns:44px 1fr;grid-template-rows:auto auto;width:100%;min-height:61px;padding:8px 11px;text-align:left;border:0;border-top:1px solid rgba(var(--theme-contrast-rgb),.055);background:none}
  .tkk-mobile-more-icon{grid-row:1/3;align-self:center;font-size:22px;color:rgba(var(--theme-accent-strong-rgb),.72)}
  .tkk-mobile-more b{font-family:'Cormorant Garamond',serif;font-size:17px;font-weight:500;color:rgba(var(--theme-heading-rgb),.9)}
  .tkk-mobile-more small{font-size:9px;color:rgba(var(--theme-text-rgb),.4)}
}
@media (prefers-reduced-motion:reduce){.tkk.theme-madness::before{animation:none}}

.tkk-desktop-guide{position:absolute;z-index:34;top:24px;right:26px;display:grid;justify-items:end;gap:6px;max-width:calc(100% - 120px)}
.tkk-desktop-guide h1{margin:0;color:var(--ds-ink);font:600 28px/1.15 var(--ds-serif)}
.tkk-desktop-guide summary{display:flex;list-style:none}
.tkk-desktop-guide summary::-webkit-details-marker{display:none}
.tkk-desktop-guide details{position:relative;justify-self:end}
.tkk-desktop-guide details[open] summary{border-color:var(--theme-accent);background:var(--theme-surface)}
.tkk-desktop-guide-list{position:absolute;top:calc(100% + 8px);right:0;display:grid;gap:10px;width:240px;max-height:calc(100dvh - 160px);overflow:auto;padding:12px;border:1px solid var(--ds-control-border);border-radius:var(--ds-control-radius);background:var(--theme-surface);box-shadow:0 12px 32px #0006}
.tkk-desktop-guide-list h2{margin:0 0 3px;padding:4px 8px;color:var(--ds-muted-text);font:700 var(--ds-label)/1.4 var(--ds-sans)}
.tkk-desktop-guide-list button{display:block;width:100%;min-height:32px;border-radius:6px;padding:5px 8px;color:var(--ds-ink);font:500 .875rem/1.3 var(--ds-sans);text-align:left;cursor:pointer}
.tkk-desktop-guide-list button:hover{background:var(--ds-selected-fill)}
.tkk.ds-atlas .tkk-rings{opacity:var(--ds-thread-opacity)}
@media (max-width:760px){
  .tkk-desktop-guide{display:none}
  .tkk-mobile .tkk-mobile-search,.tkk-mobile .tkk-mobile-back{width:44px;height:44px;border-radius:var(--ds-control-radius);padding:0;border-color:var(--ds-control-border)}
  .tkk-mobile .tkk-mobile-system-copy small,.tkk-mobile .tkk-mobile-kicker{font:650 var(--ds-label)/1.25 var(--ds-sans);letter-spacing:.07em;color:var(--ds-muted-text)}
  .tkk-mobile .tkk-mobile-group h3{font:650 var(--ds-label)/1.25 var(--ds-sans);letter-spacing:.1em;color:var(--ds-muted-text)}
}
</style>
