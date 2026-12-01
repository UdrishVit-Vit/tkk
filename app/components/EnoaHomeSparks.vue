<script setup>
const props = defineProps({
  point: Object,
  motion: String,
  centerOffset: { type: Number, default: 34 },
})

const canvas = ref(null)
const { theme } = useKnotTheme()
const colors = {
  void: '#C4D9F3', shamas: '#FFD4A6', manu: '#C2E1F6', madness: '#E0BEFF',
}

let media, ctx, observer, raf, width, height
let lastTime = 0
let arrival = null
const motes = []
const count = 16
const center = () => ({ x: .5 + props.centerOffset / width, y: .5 })

function origin(index, initial = false) {
  const angle = index * 2.39996 + Math.random() * .42
  const x = Math.cos(angle), y = Math.sin(angle)
  const edge = .54 / Math.max(Math.abs(x), Math.abs(y))
  return {
    x: .5 + x * edge, y: .5 + y * edge,
    bend: (index % 2 ? 1 : -1) * (.06 + Math.random() * .08),
    t: initial ? Math.random() * .92 : 0, speed: .047 + Math.random() * .044,
  }
}

function pointOnArc(from, to, t) {
  const dx = to.x - from.x, dy = to.y - from.y
  const arc = Math.sin(Math.PI * t) * from.bend
  return { x: from.x + dx * t - dy * arc, y: from.y + dy * t + dx * arc }
}

function drawDot(point, opacity, radius) {
  ctx.globalAlpha = opacity
  ctx.beginPath()
  ctx.arc(point.x * width, point.y * height, radius, 0, 2 * Math.PI)
  ctx.fill()
}

function resize() {
  const size = canvas.value.getBoundingClientRect()
  width = size.width
  height = size.height
  const density = Math.min(devicePixelRatio, 2)
  canvas.value.width = Math.round(width * density)
  canvas.value.height = Math.round(height * density)
  ctx?.setTransform(density, 0, 0, density, 0, 0)
  update()
}

function update() {
  cancelAnimationFrame(raf)
  lastTime = 0
  ctx?.clearRect(0, 0, width, height)
  if (ctx && width && height && !media.matches && !document.hidden && props.motion !== 'off') {
    raf = requestAnimationFrame(draw)
  }
}

function draw(time) {
  const dt = lastTime ? Math.min(.05, (time - lastTime) / 1000) : 0
  lastTime = time
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = colors[theme.value]
  const destination = center()
  for (let i = 0; i < count; i++) {
    const mote = motes[i] ?? (motes[i] = origin(i, true))
    mote.t += dt * mote.speed * (props.motion === 'low' ? .55 : 1)
    if (mote.t >= 1) {
      motes[i] = origin(i)
    } else if (!arrival?.motes.some(spark => spark.index === i)) {
      drawDot(pointOnArc(mote, destination, mote.t), .43 * Math.sin(Math.PI * mote.t), 1.15)
    }
  }

  if (arrival) {
    arrival.time += dt
    for (const spark of arrival.motes) {
      const t = Math.min(1, arrival.time / spark.duration)
      if (t < 1) drawDot(pointOnArc(spark, arrival.target, t * t * (3 - 2 * t)), .9, 1.65)
    }
    if (arrival.time >= .39) arrival = null
  }

  ctx.globalAlpha = 1
  raf = requestAnimationFrame(draw)
}

watch(() => props.point, point => {
  if (!point || !width || !height || !motes.length) return
  const mid = center()
  const target = { x: mid.x + point.x / width, y: mid.y + point.y / height }
  const nearest = motes.map((mote, index) => ({ ...pointOnArc(mote, mid, mote.t), index }))
    .sort((a, b) => Math.hypot(a.x - target.x, a.y - target.y) - Math.hypot(b.x - target.x, b.y - target.y))
    .slice(0, 3)
  arrival = {
    target, time: 0,
    motes: nearest.map((spark, i) => ({ ...spark, bend: i % 2 ? -.24 : .22, duration: .27 + i * .06 })),
  }
})

watch(() => props.motion, update)
onMounted(() => {
  ctx = canvas.value.getContext('2d')
  media = matchMedia('(prefers-reduced-motion: reduce)')
  observer = new ResizeObserver(resize)
  observer.observe(canvas.value)
  media.addEventListener('change', update)
  document.addEventListener('visibilitychange', update)
  resize()
})
onUnmounted(() => {
  cancelAnimationFrame(raf)
  observer?.disconnect()
  media?.removeEventListener('change', update)
  document.removeEventListener('visibilitychange', update)
})
</script>

<template>
  <canvas ref="canvas" class="enoa-home-sparks" aria-hidden="true" />
</template>

<style scoped>
.enoa-home-sparks { position: absolute; z-index: 1; inset: 0; width: 100%; height: 100%; pointer-events: none; }
@media (max-width: 760px) { .enoa-home-sparks { display: none; } }
</style>
