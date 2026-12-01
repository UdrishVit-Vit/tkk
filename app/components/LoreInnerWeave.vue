<script setup>
import { IMG, nodeImg } from '~/data/hub.js'
import { PARALLEL_TRACE, SINGLE_TRACE, WEAVE_ECHO, WEAVE_TRACE } from '~/data/cosmogramThreads.js'
import { SECTION_ROUTES_BY_SYSTEM } from '~/data/sectionRoutes.js'

const props = defineProps({
  pendingRoute: { type: String, default: null },
  previousRoute: { type: String, default: null },
  motion: { type: String, default: 'full' },
  thread: { type: String, default: 'weave' },
  branchLayout: Boolean,
})
const emit = defineEmits(['navigate'])
const { theme } = useKnotTheme()
const branchTrace = computed(() => props.thread === 'single' ? SINGLE_TRACE : props.thread === 'double' ? PARALLEL_TRACE : WEAVE_TRACE)
const material = computed(() => `/assets/enoa-materials/${theme.value}-material.webp`)


// Scale and light compensate for the emblems’ different ink density and transparent margins.
const emblemOptics = {
  pantheon: [.94, 1.17],
  shards: [.92, 1.12],
  geography: [1.05, 1.30],
  factions: [1.02, 1.25],
  history: [1.05, 1.21],
  guilds: [.94, 1.16],
  tales: [1.07, 1.30],
  uzly: [.92, 1.14],
  glossary: [1.11, 1.33],
  calendar: [1.02, 1.17],
}

// The emblems follow one perimeter, in clockwise reading order.
const nodes = [
  ['Пантеон', 500, 84, 'north', 'M500 113V151', ''],
  ['Осколки', 680, 122, 'east', 'M655 143 627 171V191', 'L705 267V323'],
  ['География', 785, 235, 'east', 'M756 235H737L705 267', 'V323'],
  ['Фракции', 785, 411, 'east', 'M756 411H737L705 379', 'V323'],
  ['Нить Башни Мафраш', 680, 517, 'south', 'M655 496 627 468V455', 'L586 495H500'],
  ['Гильдии', 500, 565, 'south', 'M500 536V495', ''],
  ['Сказания', 320, 517, 'south', 'M345 496 373 468V455', 'L414 495H500'],
  ['Узлы', 215, 411, 'west', 'M244 411H263L295 379', 'V323'],
  ['Глоссарий', 215, 235, 'west', 'M244 235H263L295 267', 'V323'],
  ['Календарь', 320, 122, 'west', 'M345 143 373 171V191', 'L295 267V323'],
].map(([label, x, y, axis, strand, bindingSegment]) => {
  const to = SECTION_ROUTES_BY_SYSTEM.lore[label]
  const [scale, light] = emblemOptics[to.split('/').at(-1)]
  return {
    label, to, x, y, icon: nodeImg(label, 'lore'), strand, axis, bindingSegment,
    style: {
      '--x': `${x / 10}%`,
      '--y': `${y / 6.74}%`,
      '--mark-scale': scale,
      '--mark-light': light,
    },
  }
})

const branchConnections = {
  pantheon: ['north', 0, 1, 'M500 177V128', 'M506 176V128'],
  shards: ['north', -1, 0, 'M500 177H532L556 153H608L620 159H630L645 144V130',
    'M503 183H535L559 159H608L611 157 M617 155L620 153H627L640 140V126'],
  geography: ['east', -1, 0, 'M654 323H678L707 294V264L736 235H740L750 229',
    'M654 317H675L701 291V261L733 229H740L743 231 M747 233L750 235'],
  factions: ['east', -1, 0, 'M654 323H678L707 352V382L736 411H740L750 417',
    'M654 329H675L701 355V385L733 417H740L743 415 M747 413L750 411'],
  history: ['south', -1, 0, 'M500 486H538L555 503H606L618 497H630L645 512',
    'M503 480H540L557 497H606L609 499 M615 501L618 503H627L641 517'],
  guilds: ['south', 0, -1, 'M500 486V524', 'M494 486V524'],
  tales: ['south', 1, 0, 'M500 486H462L445 503H394L382 497H370L355 512',
    'M497 480H460L443 497H394L391 499 M385 501L382 503H373L359 517'],
  uzly: ['west', 1, 0, 'M346 323H322L293 352V382L264 411H260L250 417',
    'M346 329H325L299 355V385L267 417H260L257 415 M253 413L250 411'],
  glossary: ['west', 1, 0, 'M346 323H322L293 294V264L264 235H260L250 229',
    'M346 317H325L299 291V261L267 229H260L257 231 M253 233L250 235'],
  calendar: ['north', 1, 0, 'M500 177H468L444 153H392L380 159H370L355 144V130',
    'M497 183H465L441 159H392L389 157 M383 155L380 153H373L360 140V126'],
}
const sealRadius = 31
const portInset = 3
const branchNodes = nodes.map(node => {
  const [branch, dx, dy, line, echo] = branchConnections[node.to.split('/').at(-1)]
  const { x, y } = node
  const sideX = x + dx * (sealRadius - portInset)
  const sideY = y + dy * (sealRadius - portInset)
  const reversePorts = ['shards', 'factions', 'tales', 'glossary'].includes(node.to.split('/').at(-1))
  const direction = reversePorts ? -1 : 1
  const first = [sideX - dy * portInset * direction, sideY + dx * portInset * direction]
  const second = [2 * sideX - first[0], 2 * sideY - first[1]]
  const rim = [first, [x - dy * sealRadius * direction, y + dx * sealRadius * direction],
    [x - dx * sealRadius, y - dy * sealRadius],
    [x + dy * sealRadius * direction, y - dx * sealRadius * direction], second]
  return {
    ...node, branch,
    line: `${line}L${first.join(' ')}`,
    echo: `${echo}L${second.join(' ')}`,
    frame: `M${rim.map(point => point.join(' ')).join('L')}`,
  }
})
const coreFrame = 'M496 240 476 260H461L432 289V305L417 320 M417 327 432 342V359L462 389H471L497 423 M504 423 529 389H538L568 359V341L583 326 M583 319 568 304V289L539 260H523L503 240'
const coreField = 'M500 240 476 260H461L432 289V305L417 323 432 342V359L462 389H471L500 423 529 389H538L568 359V341L583 323 568 304V289L539 260H523Z'
const coreCorners = [[452, 287], [548, 287], [548, 367], [452, 367]]
const homeBranches = [
  { id: 'north', x: 500, y: 323, angle: 90 },
  { id: 'east', x: 500, y: 323, angle: 180 },
  { id: 'south', x: 500, y: 340, angle: 270 },
  { id: 'west', x: 500, y: 323, angle: 0 },
]

const foldSegments = {
  north: 'V191L511 202V212L500 223',
  east: 'H655L644 312H634L623 323H606',
  south: 'V454L489 443V433L500 422',
  west: 'H345L356 334H366L377 323H394',
}

const motifId = `${useId()}-diamond`
const coreArtworkId = `${motifId}-surface`
const coreClipId = `${motifId}-cut`
const coreStitchId = `${motifId}-twill`
const coreShadeId = `${motifId}-shade`
const seamId = `${motifId}-seam`
const medallionMask = `${motifId}-crossings`
const sideFoldMask = `${motifId}-fold-crossings`
const stitchId = `${motifId}-join`
const border = 'M414 151H586L705 267V379L586 495H414L295 379V267Z'
const borderSeam = 'M418 160H582L696 271V375L582 486H418L304 375V271Z'
const borderStuds = [
  [414,151], [586,151], [705,267], [705,379],
  [586,495], [414,495], [295,379], [295,267],
]
const guardStitches = borderStuds.flatMap(([x, y], index) => {
  const [nextX, nextY] = borderStuds[(index + 1) % borderStuds.length]
  const dx = nextX - x
  const dy = nextY - y
  const steps = Math.round(Math.hypot(dx, dy) / 22)
  const angle = Math.atan2(dy, dx) * 180 / Math.PI
  return Array.from({ length: steps - 1 }, (_, step) => {
    const fraction = (step + 1) / steps
    return `translate(${x + dx * fraction} ${y + dy * fraction}) rotate(${angle})`
  })
})
const folds = [
  { axis: 'north', x: 500, y: 212, connector: 'M500 151V164' },
  { axis: 'east', x: 633, y: 323, connector: 'M685 323H705' },
  { axis: 'south', x: 500, y: 434, connector: 'M500 482V495' },
  { axis: 'west', x: 367, y: 323, connector: 'M295 323H315' },
]
const cornerMotifs = [[389, 223], [611, 223], [611, 423], [389, 423]]

const chart = ref(null)
const hovered = ref(null)
const focused = ref(null)
const sparkPoint = ref(null)
const activeRoute = computed(() => props.pendingRoute ?? focused.value ?? hovered.value)
const activeNode = computed(() => nodes.find(node => node.to === activeRoute.value))
const selectedBranch = computed(() => branchNodes.find(node => node.to === activeRoute.value)?.branch)
const activeTrace = computed(() => {
  const node = activeNode.value
  return node ? [node.strand, node.bindingSegment, foldSegments[node.axis]].join(' ') : ''
})

function pointAt(element) {
  const bounds = chart.value.getBoundingClientRect()
  const icon = element.querySelector('img').getBoundingClientRect()
  sparkPoint.value = {
    x: icon.left + icon.width / 2 - bounds.left - bounds.width / 2,
    y: icon.top + icon.height / 2 - bounds.top - bounds.height / 2,
  }
}

function enter(event, node) {
  if (event.pointerType === 'touch') return
  hovered.value = node.to
  pointAt(event.currentTarget)
}

function focus(event, node) {
  if (!event.currentTarget.matches(':focus-visible')) return
  focused.value = node.to
  pointAt(event.currentTarget)
}

function activate(event, node) {
  if (event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  pointAt(event.currentTarget)
  emit('navigate', event, node.to)
}
</script>

<template>
  <main class="inner-weave" :class="{ 'branch-layout': branchLayout }" :data-motion="motion">
    <nav ref="chart" class="cosmogram" aria-labelledby="inner-lore-title" :data-active="Boolean(activeRoute) || undefined">
      <!-- Keep the accessible heading compatible with the installed DEV health check. -->
      <h1 v-if="branchLayout" id="inner-lore-title" class="sr-only" v-html="'<span class=&quot;living-knot-label&quot;>Lore</span>'" />
      <EnoaHomeSparks :point="sparkPoint" :motion="motion" :center-offset="0" />
      <svg v-if="branchLayout" class="threads branch-threads" viewBox="0 0 1000 674" aria-hidden="true">
        <defs>
          <clipPath :id="coreClipId"><path :d="coreField" /></clipPath>
          <pattern :id="coreStitchId" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <path class="weft-shadow" d="M0 1H12M0 7H12 M1 0V6M7 6V12" />
            <path class="weft-light" d="M0 2H12M0 8H12 M2 0V6M8 6V12" />
          </pattern>
          <radialGradient :id="coreShadeId" cx=".49" cy=".46" r=".61">
            <stop class="medallion-shade-middle" offset="0%" />
            <stop class="medallion-shade-middle" offset="42%" />
            <stop class="medallion-shade-seam" offset="76%" />
            <stop class="medallion-shade-edge" offset="100%" />
          </radialGradient>
          <g :id="coreArtworkId" :clip-path="`url(#${coreClipId})`">
            <path :d="coreField" class="core-field" />
            <image :href="material" class="core-material" x="416" y="239" width="168" height="185" preserveAspectRatio="xMidYMid slice" />
            <path :d="coreField" :fill="`url(#${coreStitchId})`" class="core-twill" />
            <path :d="coreField" :fill="`url(#${coreShadeId})`" class="core-shade" />
          </g>
        </defs>
        <path class="branch-guide" d="M500 126 795 323 500 520 205 323Z" />
        <use :href="`#${coreArtworkId}`" class="core-artwork" />
        <path :d="coreFrame" class="core-frame" />
        <path :d="coreFrame" class="core-inlay" transform="translate(500 330) scale(.91) translate(-500 -330)" />
        <g v-for="[x, y] in coreCorners" :key="`core-${x}-${y}`" class="core-ornament"
          :transform="`translate(${x} ${y})`">
          <path d="M0-8 8 0 0 8-8 0Z M0-3 3 0 0 3-3 0Z M0-14V-11M0 11V14" />
        </g>
        <g v-for="node in branchNodes" :key="node.to" class="branch-end"
          :class="{ 'is-lit': activeRoute === node.to }" :data-thread="node.to">
          <path :d="node.frame" class="thread-frame" />
          <path :d="node.line" />
          <path v-if="thread !== 'single'" :d="node.echo" class="branch-echo" />
        </g>
        <g v-for="branch in homeBranches" :key="branch.id" class="shared-branch"
          :class="{ 'is-lit': selectedBranch === branch.id }"
          :transform="`translate(${branch.x} ${branch.y}) rotate(${branch.angle}) translate(-83 0) scale(${71 / 87} 1) translate(-241 -300)`">
          <path :d="branchTrace" />
          <path v-if="thread === 'double'" :d="PARALLEL_TRACE" transform="translate(0 5)" class="branch-echo" />
          <path v-if="thread === 'weave'" :d="WEAVE_ECHO" class="branch-echo" />
          <path v-if="selectedBranch === branch.id && motion !== 'off'" :d="WEAVE_TRACE"
            class="branch-resonance" pathLength="1" />
        </g>
      </svg>
      <svg v-else class="threads" viewBox="0 0 1000 674" aria-hidden="true">
        <defs>
          <path :id="motifId" vector-effect="non-scaling-stroke" d="M0-83 25-58H40L67-31V-16L83 0 67 16V31L40 58H25L0 83-25 58H-40L-67 31V16L-83 0-67-16V-31L-40-58H-25Z" />
          <linearGradient :id="seamId" x1="0%" y1="0%" x2="95%" y2="100%">
            <stop class="fabric-accent" offset="0%" />
            <stop class="fabric-thread" offset="32%" />
            <stop class="fabric-edge" offset="61%" />
            <stop class="fabric-accent" offset="100%" />
          </linearGradient>
          <mask :id="medallionMask" maskUnits="userSpaceOnUse" x="290" y="146" width="420" height="354">
            <rect x="290" y="146" width="420" height="354" fill="white" />
            <path d="M500 228V237M500 409V418"
              fill="none" stroke="black" stroke-width="16" stroke-linecap="round" />
          </mask>
          <mask :id="sideFoldMask" maskUnits="userSpaceOnUse" x="290" y="146" width="420" height="354">
            <rect x="290" y="146" width="420" height="354" fill="white" />
            <circle cx="408" cy="323" r="10" fill="black" />
            <circle cx="592" cy="323" r="10" fill="black" />
          </mask>
          <marker :id="stitchId" viewBox="-4 -4 8 8" refX="0" refY="0"
            markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto">
            <path class="strand-knot" d="M0 -3 3 0 0 3-3 0Z" />
          </marker>
        </defs>

        <g class="binding">
          <path class="binding-bed" :d="border" />
          <path class="binding-edge" :d="border" />
          <path v-if="thread !== 'single'" class="binding-seam" :d="borderSeam" />
          <path v-for="transform in guardStitches" :key="transform" :transform="transform"
            class="guard-stitch" d="M-8 0-4-4H4L8 0 4 4H-4Z M-3 0 0-2 3 0 0 2Z" />
          <use v-for="[x, y] in borderStuds" :key="`border-${x}-${y}`" :href="`#${motifId}`"
            :transform="`translate(${x} ${y}) scale(.084)`" class="binding-stud" />
        </g>

        <g v-for="fold in folds" :key="fold.axis" class="fold" :class="{ 'is-awake': activeNode?.axis === fold.axis }"
          :mask="thread === 'weave' && (fold.axis === 'west' || fold.axis === 'east') ? `url(#${sideFoldMask})` : undefined">
          <path class="fold-connector" :d="fold.connector" />
          <g :transform="`translate(${fold.x} ${fold.y}) scale(.62 .58)`">
            <use :href="`#${motifId}`" class="fold-face" />
            <use v-if="thread !== 'single'" :href="`#${motifId}`" class="fold-seam" transform="scale(.86)" />
            <path class="fold-petals" d="M0-51 16-35 9-28 0-37-9-28-16-35Z M51 0 35 16 28 9 37 0 28-9 35-16Z M0 51-16 35-9 28 0 37 9 28 16 35Z M-51 0-35-16-28-9-37 0-28 9-35 16Z" />
            <use :href="`#${motifId}`" class="fold-mark" transform="scale(.25)" />
          </g>
        </g>

        <g v-for="[x, y] in cornerMotifs" :key="`corner-${x}-${y}`" class="corner-stamp"
          :transform="`translate(${x} ${y})`">
          <use :href="`#${motifId}`" transform="scale(.18)" />
          <use :href="`#${motifId}`" transform="translate(-25 0) scale(.073)" />
          <use :href="`#${motifId}`" transform="translate(25 0) scale(.073)" />
          <use :href="`#${motifId}`" transform="translate(0 -23) scale(.073)" />
          <use :href="`#${motifId}`" transform="translate(0 23) scale(.073)" />
        </g>

        <g class="medallion" :mask="thread === 'weave' ? `url(#${medallionMask})` : undefined">
          <g transform="translate(500 323) scale(1.25 1.18)">
            <use :href="`#${motifId}`" class="medallion-field" />
            <use :href="`#${motifId}`" class="medallion-bed" :style="{ stroke: `url(#${seamId})` }" />
            <use :href="`#${motifId}`" class="medallion-edge" />
            <use v-if="thread !== 'single'" :href="`#${motifId}`" class="medallion-seam" transform="scale(.91)" />
            <use v-if="thread === 'weave'" :href="`#${motifId}`" class="medallion-stitch" transform="scale(.96)" />
          </g>
        </g>
        <path v-for="node in nodes" :key="node.to" :d="node.strand" class="strand" :marker-end="`url(#${stitchId})`"
          :class="{ 'is-active': activeRoute === node.to }" :data-thread="node.to" />
        <path v-if="activeTrace" :key="activeRoute" :d="activeTrace"
          class="active-trace" pathLength="1" />
      </svg>
      <div class="center">
        <svg v-if="branchLayout" class="mobile-core" viewBox="405 225 190 210" aria-hidden="true">
          <use :href="`#${coreArtworkId}`" class="core-artwork" />
          <path :d="coreFrame" class="core-frame" />
          <path :d="coreFrame" class="core-inlay" transform="translate(500 330) scale(.91) translate(-500 -330)" />
        </svg>
        <NuxtLink to="/" class="center-link" aria-label="На главную">
          <img :src="IMG.lore" alt="" width="110" height="110">
        </NuxtLink>
        <h1 v-if="!branchLayout" id="inner-lore-title">Lore</h1>
      </div>
      <NuxtLink v-for="node in nodes" :key="node.to" :to="node.to" no-prefetch class="seal"
        :style="node.style" :data-section="node.to"
        :data-visited="previousRoute === node.to || undefined"
        :data-selected="pendingRoute === node.to || undefined"
        :data-engaged="activeRoute === node.to || undefined"
        @pointerenter="enter($event, node)" @pointerleave="hovered = null"
        @focus="focus($event, node)" @blur="focused = null"
        @click="activate($event, node)">
        <span class="emblem">
          <svg v-if="!branchLayout" class="seal-frame" viewBox="-48 -48 96 96" aria-hidden="true">
            <use :href="`#${motifId}`" class="seal-field" transform="scale(.52)" />
            <use :href="`#${motifId}`" class="seal-seam" transform="scale(.43)" />
          </svg>
          <svg v-else class="mobile-thread-frame" viewBox="-28 -28 56 56" aria-hidden="true">
            <path d="M0-27 27 0 0 27-27 0Z" />
          </svg>
          <img :src="node.icon" alt="" width="50" height="50">
        </span>
        <span class="name">{{ node.label }}</span>
      </NuxtLink>
    </nav>
  </main>
</template>

<style scoped>
.inner-weave {
  --ink: var(--theme-text);
  --thread: var(--theme-thread);
  --active: color-mix(in srgb, var(--theme-thread) 24%, var(--ink));
  --engraving: color-mix(in srgb, var(--theme-accent) 54%, var(--theme-thread));
  --binding-color: color-mix(in srgb, var(--engraving) 38%, var(--theme-surface));
  --woven-field: color-mix(in srgb, var(--theme-surface) 73%, var(--theme-canvas));
  position: absolute;
  inset: 0 0 0 68px;
  overflow: auto;
  display: grid;
  place-items: center;
  z-index: 3;
  color: var(--ink);
  padding: 10px 12px;
}
.cosmogram {
  position: relative;
  isolation: isolate;
  width: min(1050px, 100%, calc((100svh - 20px) * 1.484));
  aspect-ratio: 1000 / 674;
}
.threads { position: absolute; inset: 0; width: 100%; height: 100%; fill: none; pointer-events: none; overflow: visible; }
.threads :is(path:not(defs path), use) {
  stroke: var(--thread);
  stroke-width: 1;
  vector-effect: non-scaling-stroke;
  transition: stroke .24s, opacity .24s, fill .24s;
}
.branch-threads .branch-guide { opacity: .24; stroke-dasharray: 1 11; }
.branch-threads .core-frame {
  stroke: var(--engraving);
  stroke-width: 1.2;
  opacity: .67;
}
.core-artwork, .core-field, .core-shade, .core-twill { stroke: none; }
.core-field { fill: var(--theme-surface); }
.core-material { opacity: .76; }
.core-twill { opacity: .58; }
.weft-shadow, .weft-light { fill: none; stroke-width: .8; }
.weft-shadow { stroke: color-mix(in srgb, var(--theme-canvas) 85%, transparent); }
.weft-light { stroke: color-mix(in srgb, var(--engraving) 38%, transparent); }
.medallion-shade-middle { stop-color: var(--theme-canvas); stop-opacity: .67; }
.medallion-shade-seam { stop-color: var(--theme-canvas); stop-opacity: .12; }
.medallion-shade-edge { stop-color: var(--theme-canvas); stop-opacity: .74; }
.branch-threads .core-inlay {
  stroke: var(--thread);
  stroke-dasharray: 1 4;
  opacity: .55;
}
.branch-threads .core-ornament path { stroke: var(--engraving); opacity: .57; }
.cosmogram[data-active] .branch-threads .core-inlay { opacity: .76; }
.branch-threads .branch-end .thread-frame {
  stroke: var(--engraving);
  opacity: .68;
}
.branch-threads .branch-end.is-lit .thread-frame { stroke: var(--active); opacity: .94; }
.branch-threads .branch-end path { opacity: .49; }
.branch-threads .shared-branch path { opacity: .93; stroke-width: 1.15; }
.branch-threads :is(.branch-end, .shared-branch) .branch-echo { opacity: .52; }
.branch-threads .is-lit path { stroke: var(--active); opacity: 1; }
.branch-threads .is-lit .branch-echo { opacity: .82; }
.branch-threads .shared-branch .branch-resonance {
  stroke: var(--theme-accent-strong);
  stroke-width: 1.65;
  stroke-linecap: round;
  stroke-dasharray: .13 1;
  opacity: 0;
  animation: branch-resonance .46s ease-out both;
}
@keyframes branch-resonance {
  0% { stroke-dashoffset: .13; opacity: 0; }
  24% { opacity: .85; }
  100% { stroke-dashoffset: -.92; opacity: 0; }
}
.branch-layout .center { inset-block-start: 48.96%; }
.branch-layout .center img { width: clamp(92px, 13vh, 118px); }
.branch-layout .emblem img { width: 52px; height: 52px; }
.branch-layout .seal[data-engaged] .emblem::after { opacity: .6; }
.mobile-thread-frame, .mobile-core { display: none; }
.fabric-edge { stop-color: var(--theme-surface); }
.fabric-thread { stop-color: var(--thread); }
.fabric-accent { stop-color: var(--engraving); }
.binding .binding-bed { stroke: var(--binding-color); stroke-width: 15px; opacity: .68; }
.binding .binding-edge { stroke: var(--engraving); opacity: .63; }
.binding-seam { stroke-dasharray: 1 4; opacity: .52; }
.binding .guard-stitch {
  fill: var(--theme-canvas);
  fill-rule: evenodd;
  stroke: var(--engraving);
  opacity: .72;
}
.binding .binding-stud { fill: var(--theme-canvas); stroke: var(--engraving); opacity: .72; }
.fold :is(.fold-connector, .fold-face) { stroke: var(--engraving); opacity: .48; }
.fold .fold-face { fill: var(--woven-field); opacity: .88; }
.fold .fold-petals {
  fill: color-mix(in srgb, var(--engraving) 48%, var(--theme-surface));
  stroke: var(--engraving);
  opacity: .7;
}
.fold .fold-seam { opacity: .3; }
.fold .fold-mark { stroke: var(--engraving); opacity: .72; }
.fold.is-awake .fold-face { fill: color-mix(in srgb, var(--theme-accent) 15%, transparent); opacity: .94; }
.fold.is-awake :is(.fold-seam, .fold-mark, .fold-connector) { opacity: .86; }
.corner-stamp { opacity: .52; }
.corner-stamp use { stroke: var(--engraving); }
.medallion .medallion-field { fill: var(--woven-field); stroke: none; opacity: .74; }
.medallion .medallion-bed { stroke-width: 13px; opacity: .59; }
.medallion .medallion-edge { stroke: var(--engraving); opacity: .85; }
.medallion .medallion-seam { opacity: .5; }
.medallion .medallion-stitch { stroke: var(--ink); stroke-width: .8; stroke-dasharray: .7 3.8; opacity: .38; }
.cosmogram[data-active] .medallion-bed { opacity: .81; }
.strand { opacity: .6; }
.threads .strand-knot { fill: var(--engraving); stroke: var(--theme-canvas); }
.strand.is-active { stroke: var(--active); opacity: 1; }
.threads .active-trace {
  stroke: var(--active);
  stroke-width: 1.65;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 1;
  animation: trace-section .34s cubic-bezier(.16, 1, .3, 1) both;
}
@keyframes trace-section {
  from { stroke-dashoffset: 1; opacity: .46; }
  to { stroke-dashoffset: 0; opacity: .92; }
}
.center, .seal {
  position: absolute;
  display: grid;
  justify-items: center;
  z-index: 2;
  translate: -50% -50%;
}
.center { inset: 45.9% auto auto 50%; align-items: center; }
.center-link { position: relative; display: block; border-radius: 2px; }
.center-link::before { content: ''; position: absolute; inset: -8px; }
.center-link:focus-visible { outline: 2px solid var(--theme-focus); outline-offset: 6px; }
.center-link:is(:hover, :focus-visible) img { filter: brightness(1.2); }
.center img {
  width: clamp(88px, 9.5vh, 105px);
  height: auto;
  transition: filter .25s;
  object-fit: contain;
}
.cosmogram[data-active] .center img { filter: brightness(1.13); }
.center h1 {
  position: absolute;
  inset-block-start: calc(100% + 1px);
  font: 600 clamp(31px, 4.7vh, 48px)/.95 var(--ds-serif);
  margin: 0;
  letter-spacing: .015em;
}
.seal {
  inset: var(--y) auto auto var(--x);
  translate: -50% -29px;
  width: max-content;
  min-width: 93px;
  grid-template-rows: 58px auto;
  row-gap: 4px;
  align-items: center;
  color: var(--ink);
  text-decoration: none;
  text-align: center;
}
.emblem { position: relative; display: grid; place-items: center; width: 57px; height: 57px; }
.seal-frame {
  position: absolute;
  width: 75px;
  height: 75px;
  pointer-events: none;
  overflow: visible;
}
.seal-field {
  fill: var(--woven-field);
  stroke: var(--engraving);
  stroke-width: 1;
  opacity: .88;
  transition: stroke .25s, opacity .25s;
}
.seal-seam { fill: none; stroke: var(--thread); stroke-width: 1; opacity: .5; }
.emblem img {
  position: relative;
  width: 48px;
  height: 48px;
  object-fit: contain;
  scale: var(--mark-scale, 1);
  filter: grayscale(1) brightness(var(--mark-light, 1.22));
  transition: filter .25s;
}
.name {
  width: max-content;
  max-width: 138px;
  text-wrap: balance;
  text-underline-offset: .2em;
  paint-order: stroke fill;
  -webkit-text-stroke: 3px var(--theme-canvas);
  font: 600 clamp(19px, 2.8vh, 25px)/1.12 var(--ds-serif);
}
.seal[data-engaged] img {
  filter: grayscale(1) brightness(calc(var(--mark-light, 1.22) * 1.17));
}
.seal[data-engaged] .name { color: var(--active); }
.seal[data-engaged] .emblem::after {
  content: '';
  position: absolute;
  inset: 3px;
  opacity: .8;
  pointer-events: none;
  background:
    linear-gradient(var(--active), var(--active)) center top / 1px 5px,
    linear-gradient(var(--active), var(--active)) center bottom / 1px 5px,
    linear-gradient(var(--active), var(--active)) left center / 5px 1px,
    linear-gradient(var(--active), var(--active)) right center / 5px 1px;
  background-repeat: no-repeat;
}
.seal:is([data-engaged], [data-visited]) .seal-field { stroke: var(--active); opacity: 1; }
.seal:focus-visible { outline: 2px solid var(--theme-focus); outline-offset: 3px; }
.seal:focus-visible .name { text-decoration: underline; text-underline-offset: 4px; }

@media (min-width: 761px) and (max-width: 930px) {
  .name { font-size: 19px; }
}

@media (max-width: 760px) {
  .inner-weave { inset: 0 0 var(--ds-mobile-nav-space, 64px); align-items: start; padding: 16px 18px 24px; }
  .cosmogram {
    width: min(100%, 430px);
    aspect-ratio: auto;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 15px 32px;
  }
  .cosmogram::before {
    content: '';
    position: absolute;
    z-index: -1;
    top: 105px;
    bottom: 56px;
    left: calc(50% - 3px);
    width: 6px;
    border-inline: 1px solid var(--engraving);
    background: repeating-linear-gradient(to bottom, var(--thread) 0 1px, transparent 1px 5px) center / 1px 100% no-repeat;
    opacity: .58;
  }
  .threads { top: -49px; height: 177px; opacity: .62; }
  .threads :is(.strand, .active-trace, .binding, .corner-stamp, .fold-connector) { display: none; }
  .branch-threads { width: 0; height: 0; overflow: hidden; }
  .branch-layout .center { inset: auto; min-height: 100px; }
  .branch-layout .center img { position: relative; }
  .mobile-core {
    position: absolute;
    display: block;
    width: 108px;
    height: 118px;
    stroke: var(--engraving);
    stroke-width: 1.7;
    fill: none;
    opacity: .75;
    pointer-events: none;
  }
  .mobile-core .core-inlay { stroke: var(--thread); stroke-dasharray: 1 4; }
  .branch-layout .center img { width: 72px; }
  .branch-layout .emblem img { width: 43px; height: 43px; }
  .branch-layout .seal::before { top: 25px; }
  .mobile-thread-frame {
    display: block;
    position: absolute;
    width: 56px;
    height: 56px;
    fill: none;
    stroke: var(--engraving);
    opacity: .68;
    pointer-events: none;
  }
  .seal[data-engaged] .mobile-thread-frame { stroke: var(--active); opacity: 1; }
  .center, .seal { position: relative; inset: auto; translate: none; }
  .center { grid-column: 1 / -1; margin-block-end: 4px; }
  .center img { width: 72px; }
  .center h1 { position: static; font-size: 41px; margin-block-start: 4px; }
  .seal { width: auto; min-width: 0; min-height: 83px; grid-template-rows: 50px auto; align-content: start; }
  .seal::before {
    content: '';
    position: absolute;
    z-index: -1;
    top: 23px;
    left: calc(50% + 27px);
    right: -14px;
    height: 9px;
    border-top: 1px solid var(--thread);
    border-right: 1px solid var(--thread);
    transform: skewX(42deg);
    opacity: .58;
  }
  .seal:nth-of-type(even)::before { scale: -1 1; left: -14px; right: calc(50% + 27px); }
  .seal[data-engaged]::before { border-color: var(--active); opacity: 1; }
  .seal:nth-of-type(odd)::after {
    content: '';
    position: absolute;
    top: 21px;
    right: -21px;
    width: 10px;
    height: 10px;
    border: 1px solid var(--engraving);
    background: var(--theme-canvas);
    box-shadow: inset 0 0 0 2px var(--theme-canvas), inset 0 0 0 3px var(--thread);
    rotate: 45deg;
    pointer-events: none;
  }
  .emblem { width: 48px; height: 48px; }
  .emblem img { width: 40px; height: 40px; }
  .seal-frame { width: 62px; height: 62px; }
  .name { position: static; width: auto; max-width: 126px; font-size: 21px; }
}

.inner-weave[data-motion="off"] :is(.threads :is(path:not(defs path), use), .center img, .emblem img, .seal-field) {
  transition: none;
}
.inner-weave[data-motion="off"] .active-trace { animation: none; }

@media (prefers-reduced-motion: reduce) {
  .threads .active-trace { animation: none; }
  .branch-threads .branch-resonance { display: none; }
  .threads :is(path:not(defs path), use), .center img, .emblem img, .seal-field { transition: none; }
}
</style>
