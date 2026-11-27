import { colorChannels } from '../data/fractalWeave.js'

const TURN = 2 * Math.PI
const MAX_DELTA = .05
const THREAD_COUNT = 16

// A single path renderer, with a different direction and cadence per theme.
const LIVING_MOTION = {
  void: { heading: 'radial', direction: -1, cadence: .76, bend: .32, drift: .04, fade: .42, opacity: .26 },
  shamas: { heading: 'rays', direction: 1, cadence: 1, bend: .09, drift: 0, fade: .28, opacity: .30 },
  manu: { heading: 'mirror', direction: 1, cadence: .72, bend: .25, drift: .025, fade: .36, opacity: .32 },
  madness: { heading: 'varied', direction: 1, cadence: 1.1, bend: .57, drift: .13, fade: .31, opacity: .29 },
}

const smooth = t => t * t * (3 - 2 * t)
const clamp01 = t => Math.max(0, Math.min(1, t))

// Ambient thread particles used by the hub maps.
export function useKnotCanvas(canvasRef, density = 46, themeRef = null, paletteRef = null, livingRef = null, intensityRef = null) {
  let raf = null, detach = null
  let W = 0, H = 0, arcs = [], orbits = [], stars = [], threads = []

  function spawnThread(index, config, born) {
    const pair = Math.floor(index / 2)
    const side = index % 2 ? -1 : 1
    const seed = Math.random()
    let angle = index * TURN / THREAD_COUNT + seed * .48
    let mirror = 1
    if (config.heading === 'rays') angle = pair * TURN / 8
    if (config.heading === 'mirror') {
      angle = (pair + .5) * Math.PI / 8
      mirror = side
    }
    const direction = config.heading === 'varied' ? side : config.direction
    const variation = config.heading === 'mirror' ? (pair + 1) / 9 : seed
    return { angle, mirror, direction, born,
      lifetime: (11 + variation * 7) / config.cadence,
      phase: variation * TURN, range: .34 + variation * .29,
      bend: config.bend * (.65 + variation * .5),
    }
  }

  function drawLivingThreads(ctx, time, config, threadInk, highlightInk, intensity) {
    const span = Math.min(W, H)
    const centerX = W / 2 + 34
    const centerY = H / 2
    for (let index = 0; index < threads.length; index++) {
      let thread = threads[index]
      if (time - thread.born >= thread.lifetime) {
        thread = spawnThread(index, config, thread.born + thread.lifetime)
        threads[index] = thread
      }
      const age = clamp01((time - thread.born) / thread.lifetime)
      const reveal = smooth(clamp01(age / .24))
      const fade = smooth(clamp01((1 - age) / config.fade))
      const envelope = reveal * fade
      const head = smooth(age)
      const tail = Math.max(0, head - .42 * reveal)
      ctx.beginPath()
      let x = 0, y = 0
      for (let step = 0; step <= 9; step++) {
        const point = tail + (head - tail) * step / 9
        const distance = thread.direction === 1 ? point : 1 - point
        const angle = thread.angle + thread.bend * Math.sin(distance * Math.PI + thread.phase)
          + config.drift * Math.sin(time * .36 + thread.phase)
        const radius = span * (.10 + distance * thread.range)
        x = centerX + Math.cos(angle) * radius * thread.mirror
        y = centerY + Math.sin(angle) * radius
        if (step === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.lineWidth = 1
      ctx.lineCap = "round"
      ctx.strokeStyle = threadInk + (config.opacity * envelope * intensity).toFixed(3) + ")"
      ctx.stroke()
      ctx.fillStyle = highlightInk + (.65 * envelope * intensity).toFixed(3) + ")"
      drawSpark(ctx, "round", x, y, 2.1, 0)
    }
  }

  function spawnOrbit(dirHint) {
    const R = Math.random
    const DASHES = [[10,9],[4,6],[1,7],[18,12],[11,7,1,7],[3,4],[22,11],[6,3,1,3],[14,5,2,5]]
    const KINDS = ['solid','dash','dash','dot','chain','broken','broken','dash']
    const SHAPES = ['round','round','star','diamond','spark4']
    const GLOWS = [
      { core:'rgba(255,236,196,', halo:'rgba(216,178,108,' },
      { core:'rgba(255,210,150,', halo:'rgba(208,140,70,'  },
      { core:'rgba(255,250,235,', halo:'rgba(232,206,150,' },
      { core:'rgba(214,230,255,', halo:'rgba(150,178,232,' },
      { core:'rgba(255,224,236,', halo:'rgba(216,150,168,' },
      { core:'rgba(226,255,236,', halo:'rgba(150,210,170,' }
    ]
    const span = Math.max(W, H)
    const kind = KINDS[(R()*KINDS.length)|0]
    const r = span*(0.7 + R()*1.4)
    const dir = (dirHint!=null ? dirHint : 0) + R()*0.8
    const dist = r * (0.78 + R()*0.34)
    const cx = W/2 + Math.cos(dir)*dist
    const cy = H/2 + Math.sin(dir)*dist
    const spans = []
    if (kind==='broken'){
      let a = R()*6.283; const segs = 2 + (R()*3|0)
      for (let s=0;s<segs;s++){ const len = 0.35 + R()*0.7; spans.push([a, a+len]); a += len + (0.25 + R()*0.6) }
    }
    return {
      cx, cy, r, kind, spans,
      alpha:0.065+R()*0.085, ang0:R()*6.283,
      dash: DASHES[(R()*DASHES.length)|0], dashOff:R()*40, dashDrift:(R()-0.5)*3.2,
      lw:0.7+R()*0.8, bead:2.4+R()*2.2, beadGap:13+R()*12,
      cyc:240+R()*240, ph0:R(), dirn:(R()<0.5?1:-1),
      sz:0.9+R()*2.6, shape:SHAPES[(R()*SHAPES.length)|0], glow:GLOWS[(R()*GLOWS.length)|0], rot:R()*6.283,
      born:0, life:34+R()*46, fade:9+R()*7
    }
  }

  function drawSpark(ctx, shape, x, y, s, rot){
    if (shape==='round'){ ctx.beginPath(); ctx.arc(x,y,s*0.7,0,6.283); ctx.fill(); return }
    ctx.save(); ctx.translate(x,y); ctx.rotate(rot||0)
    if (shape==='diamond'){
      const d=s*1.0; ctx.beginPath(); ctx.moveTo(0,-d); ctx.lineTo(d*0.66,0); ctx.lineTo(0,d); ctx.lineTo(-d*0.66,0); ctx.closePath(); ctx.fill()
    } else {
      const pts = shape==='spark4' ? 4 : 5
      const ro = s*1.25, ri = s*0.42
      ctx.beginPath()
      for (let i=0;i<pts*2;i++){
        const rr = i%2 ? ri : ro, a = (i/(pts*2))*6.283 - Math.PI/2
        const px=Math.cos(a)*rr, py=Math.sin(a)*rr
        i?ctx.lineTo(px,py):ctx.moveTo(px,py)
      }
      ctx.closePath(); ctx.fill()
    }
    ctx.restore()
  }

  function build(living, config, time) {
    const N = living ? 0 : Math.round(density)
    const R = () => Math.random()
    arcs = Array.from({length:N+14}, () => {
      const big = R()<0.34
      return {
        cx:R()*W*1.4-W*0.2, cy:R()*H*1.4-H*0.2,
        r: big ? (320+R()*920) : (40+R()*360),
        a0:R()*6.283, len:0.3+R()*(big?3.4:1.7), rot:(R()-0.5)*0.00016,
        base:(big?0.016:0.04)+R()*0.05, sh:R()*6.283, shsp:0.1+R()*0.3,
        w:0.55+R()*(big?1.1:0.5)
      }
    })
    orbits = Array.from({length:living ? 0 : THREAD_COUNT}, (_, i) => {
      const o = spawnOrbit(i/16*6.283)
      o.born = -Math.random()*o.life
      return o
    })
    threads = living ? Array.from({ length: THREAD_COUNT }, (_, index) => {
      const thread = spawnThread(index, config, time)
      thread.born -= thread.lifetime * ((Math.floor(index / 2) + .5) / (THREAD_COUNT / 2))
      return thread
    }) : []
    stars = Array.from({length:living ? 26 : 48}, () => ({ x:R()*W, y:R()*H, r:0.3+R()*0.9, ph:R()*6.283, sp:0.3+R()*0.8 }))
  }

  function start() {
    const cv = canvasRef.value
    if (!cv) return
    const ctx = cv.getContext('2d')
    if (!ctx) return
    if (detach) return
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    let dpr = 0
    let time = 0, previous = null
    let palette, theme, living, config, intensity, threadInk, highlightInk

    function refresh() {
      palette = paletteRef?.value
      theme = themeRef?.value || "void"
      living = Boolean(livingRef?.value)
      config = LIVING_MOTION[theme] || LIVING_MOTION.void
      intensity = intensityRef?.value === "low" ? .5 : 1
      if (living && palette) {
        threadInk = "rgba(" + colorChannels(palette.thread) + ","
        highlightInk = "rgba(" + colorChannels(theme === "shamas" ? palette.accent : palette.accentStrong) + ","
      }
    }

    function resize() {
      const width = cv.clientWidth
      const height = cv.clientHeight
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      if (width === W && height === H && ratio === dpr) return
      W = width; H = height; dpr = ratio
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      build(living, config, time)
    }

    function draw(t) {
      const gold = palette ? 'rgba(' + colorChannels(palette.thread) + ',' : theme === 'manu'
        ? 'rgba(148,169,196,'
        : theme === 'madness'
          ? 'rgba(164,121,245,'
          : 'rgba(216,178,108,'
      const starTone = palette ? 'rgba(' + colorChannels(palette.accentStrong) + ',' : theme === 'madness' ? 'rgba(211,174,255,' : gold
      const orbitTone = !palette && theme === 'madness' ? 'rgba(116,119,232,' : gold
      ctx.clearRect(0,0,W,H)
      for (const s of stars){
        const a = 0.10 + 0.4*(0.5+0.5*Math.sin(t*s.sp + s.ph))
        ctx.fillStyle = (theme === 'madness' && Math.sin(s.ph) > 0 ? starTone : gold) + (a*0.6).toFixed(3) + ')'
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill()
      }
      ctx.setLineDash([])
      for (const a of arcs){
        const angle = a.a0 + t * 60 * a.rot
        const al = a.base * (living ? .48 : 1) * (0.55 + 0.45*Math.sin(t*a.shsp + a.sh))
        ctx.strokeStyle = gold + Math.max(0,al).toFixed(3) + ')'
        ctx.lineWidth = a.w || 0.8
        ctx.beginPath(); ctx.arc(a.cx, a.cy, a.r, angle, angle+a.len); ctx.stroke()
      }
      if (living && palette) drawLivingThreads(ctx, t, config, threadInk, highlightInk, intensity)
      for (let oi=0; oi<orbits.length; oi++){
        const o = orbits[oi]
        const age = t - o.born
        if (age >= o.life){
          const fresh = spawnOrbit(Math.random()*6.283)
          fresh.born = t
          orbits[oi] = fresh
          continue
        }
        let env = 1
        if (age < o.fade) env = age/o.fade
        else if (age > o.life - o.fade) env = Math.max(0, (o.life - age)/o.fade)
        env = env*env*(3-2*env)
        const p = ((t/o.cyc + o.ph0) % 1 + 1) % 1
        const TR = 0.42
        let lit, sparkOn = false, sparkProg = 0
        if (p < TR){ sparkOn = true; sparkProg = p/TR; lit = Math.pow(sparkProg, 0.7) }
        else { lit = Math.pow(1 - (p-TR)/(1-TR), 2.2) }
        const al = (o.alpha * (0.4 + 2.9*lit) * env).toFixed(3)
        ctx.strokeStyle = orbitTone + al + ')'
        ctx.fillStyle = starTone + al + ')'
        ctx.lineWidth = o.lw + 0.8*lit
        ctx.lineCap = 'round'
        if (o.kind==='chain'){
          const n = Math.min(220, Math.max(10, Math.round((6.283*o.r)/o.beadGap)))
          for (let i=0;i<n;i++){
            const a = o.ang0 + (i/n)*6.283 + t*0.04*o.dashDrift*0.2
            const px = o.cx + Math.cos(a)*o.r, py = o.cy + Math.sin(a)*o.r
            ctx.beginPath(); ctx.arc(px, py, (i%2?o.bead*0.45:o.bead*0.9), 0, 6.283); ctx.fill()
          }
        } else if (o.kind==='broken'){
          ctx.setLineDash([])
          for (const sp of o.spans){
            ctx.beginPath(); ctx.arc(o.cx, o.cy, o.r, sp[0], sp[1]); ctx.stroke()
          }
        } else {
          if (o.kind==='dot') ctx.setLineDash([1, Math.max(5,o.beadGap*0.5)])
          else if (o.kind==='dash') ctx.setLineDash(o.dash)
          else ctx.setLineDash([])
          ctx.lineDashOffset = o.dashOff + t * o.dashDrift
          ctx.beginPath(); ctx.arc(o.cx, o.cy, o.r, 0, 6.283); ctx.stroke()
        }
        ctx.setLineDash([])
        if (sparkOn){
          const ang = o.ang0 + o.dirn * sparkProg * 6.283
          const px = o.cx + Math.cos(ang)*o.r, py = o.cy + Math.sin(ang)*o.r
          const core = palette ? starTone : theme === 'manu' ? 'rgba(246,247,248,' : o.glow.core
          const halo = palette ? gold : theme === 'manu' ? 'rgba(54,64,82,' : o.glow.halo
          const rad = o.sz + 3.0
          const g = ctx.createRadialGradient(px,py,0,px,py,rad)
          g.addColorStop(0, core + (0.98*env).toFixed(3) + ')')
          g.addColorStop(0.5, halo + (0.4*env).toFixed(3) + ')')
          g.addColorStop(1, halo + '0)')
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px,py,rad,0,6.283); ctx.fill()
          ctx.fillStyle = core + (0.97*env).toFixed(3) + ')'
          drawSpark(ctx, o.shape, px, py, o.sz, o.rot + t*0.3*o.dirn)
        }
      }
    }

    function isStatic() {
      return motionQuery.matches || (living && intensityRef?.value === "off")
    }

    function frame(now) {
      raf = null
      if (document.hidden || isStatic()) return
      if (Math.min(window.devicePixelRatio || 1, 2) !== dpr) resize()
      if (!W || !H) return
      if (previous !== null) time += Math.min(MAX_DELTA, Math.max(0, (now - previous) / 1000)) * (living ? intensity : 1)
      previous = now
      draw(time)
      raf = requestAnimationFrame(frame)
    }

    function sync() {
      if (raf !== null) cancelAnimationFrame(raf)
      raf = null
      previous = null
      if (!W || !H || document.hidden) return
      if (isStatic()) draw(time)
      else raf = requestAnimationFrame(frame)
    }

    function onResize() {
      resize()
      sync()
    }

    refresh()
    resize()
    window.addEventListener("resize", onResize)
    document.addEventListener("visibilitychange", sync)
    motionQuery.addEventListener("change", sync)
    const stopPalette = watch([themeRef, paletteRef, livingRef].filter(Boolean), () => {
      refresh()
      build(living, config, time)
      sync()
    })
    const stopIntensity = intensityRef ? watch(intensityRef, () => { refresh(); sync() }) : null
    detach = () => {
      window.removeEventListener("resize", onResize)
      document.removeEventListener("visibilitychange", sync)
      motionQuery.removeEventListener("change", sync)
      stopPalette()
      stopIntensity?.()
    }
    sync()
  }

  function stop() {
    if (raf !== null) cancelAnimationFrame(raf)
    raf = null
    detach?.()
    detach = null
    W = 0; H = 0
    arcs = []; orbits = []; stars = []; threads = []
  }

  return { start, stop }
}
