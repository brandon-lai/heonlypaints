import { HEX } from "./design"
import type { Palette, Season, TimeOfDay, Weather } from "./scene"

/**
 * The reveal: a painting made in front of you, in the order an Impressionist
 * works, while the real one is being generated.
 *
 * 1. Underpainting: thin toned washes swept across the primed canvas.
 * 2. Blocking in: big masses of colour from the scene spec, sky above the
 *    horizon and ground below, lit from where the time of day puts the sun.
 * 3. Broken colour: once the image arrives, thousands of strokes sampled from
 *    it, large to small, each laid along the local edge.
 *
 * The caller then fades the real image in on top (the varnish). Every phase has
 * a minimum length, so a painting that arrives at once still gets painted.
 */

export type Spec = { palette: Palette; time: TimeOfDay; weather: Weather; season: Season }
export type RevealPhase = "underpainting" | "blocking" | "broken" | "varnishing" | "done"

type RGB = [number, number, number]

const UNDER_MS = 1800
const BLOCK_MS = 2600
const BROKEN_MS = 3800
export const VARNISH_MS = 1000
const REDUCED_MIN_MS = 1200
export const REDUCED_VARNISH_MS = 400

const PALETTES: Record<Palette, { sky: string[]; ground: string[]; accent: string }> = {
  blues_violets: { sky: ["#a9b6dd", "#c9c6e6", "#e6dcea", "#8c9fd0"], ground: ["#3f5487", "#5f5a94", "#6f86b8", "#2f3f6e"], accent: "#e8a98c" },
  warm_golds: { sky: ["#f3d9a0", "#f6e6c2", "#e9b978", "#f0c98d"], ground: ["#b0743a", "#8a5a33", "#c9924f", "#6f4a2e"], accent: "#7f8fc4" },
  greens_pinks: { sky: ["#dfe7c8", "#f2d3d6", "#c9dcc0", "#f6e4e0"], ground: ["#4f7d4c", "#7ea35e", "#d38f9f", "#3a5e45"], accent: "#e46f6f" },
  grey_lavender: { sky: ["#cfcdd9", "#e3dfe6", "#b9b8cc", "#d9d4cf"], ground: ["#7d7b8f", "#9b97a8", "#6a6c7c", "#a8a092"], accent: "#d9b27a" },
}

const LIGHT: Record<TimeOfDay, { x: number; y: number; tint: string; dim: number }> = {
  dawn: { x: 0.18, y: 0.5, tint: "#f6c9b8", dim: 0.1 },
  morning: { x: 0.25, y: 0.25, tint: "#fbf0d6", dim: 0 },
  midday: { x: 0.5, y: 0.05, tint: "#ffffff", dim: 0 },
  afternoon: { x: 0.75, y: 0.25, tint: "#fbe7c0", dim: 0 },
  golden_hour: { x: 0.82, y: 0.48, tint: "#f6c470", dim: 0.05 },
  dusk: { x: 0.8, y: 0.52, tint: "#c99ac2", dim: 0.25 },
  night: { x: 0.7, y: 0.15, tint: "#d8def0", dim: 0.55 },
}

const IMPRIMATURA: RGB = [196, 176, 150]
const NEUTRAL_SKY: RGB = [214, 214, 222]
const NEUTRAL_GROUND: RGB = [150, 148, 156]

const rgb = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const css = (c: RGB) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

function seeded(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Options = { seed: string; reduced: boolean; onPhase: (phase: RevealPhase) => void }

export class Reveal {
  private ctx: CanvasRenderingContext2D
  private r: () => number
  private w = 0
  private h = 0
  private dpr = 1
  private spec: Spec | null = null
  private sample: { data: Uint8ClampedArray; w: number; h: number } | null = null
  private phase: RevealPhase | "primed" = "primed"
  private phaseClock = 0
  private last = 0
  private raf = 0
  private horizon: number
  private laid = 0
  private brokenTotal = 0

  constructor(
    private canvas: HTMLCanvasElement,
    private opts: Options,
  ) {
    this.ctx = canvas.getContext("2d", { alpha: false })!
    this.r = seeded(opts.seed)
    this.horizon = 0.42 + this.r() * 0.2
    this.resize()
  }

  start() {
    this.enter("underpainting")
    if (this.opts.reduced) this.wash(1, true)
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.tick)
  }

  destroy() {
    cancelAnimationFrame(this.raf)
  }

  setSpec(spec: Spec) {
    this.spec = spec
    if (this.opts.reduced) this.wash(1, true)
  }

  setImage(img: HTMLImageElement) {
    const w = 96
    const h = Math.max(1, Math.round((w * img.naturalHeight) / img.naturalWidth))
    const off = document.createElement("canvas")
    off.width = w
    off.height = h
    const c = off.getContext("2d", { willReadFrequently: true })!
    c.drawImage(img, 0, 0, w, h)
    this.sample = { data: c.getImageData(0, 0, w, h).data, w, h }
  }

  /** Follows the element's CSS size; the paint so far is stretched to fit, which is how a re-stretched canvas looks anyway. */
  resize() {
    const rect = this.canvas.getBoundingClientRect()
    const w = Math.max(1, Math.round(rect.width))
    const h = Math.max(1, Math.round(rect.height))
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    if (w === this.w && h === this.h && dpr === this.dpr) return
    let copy: HTMLCanvasElement | null = null
    if (this.w && this.h) {
      copy = document.createElement("canvas")
      copy.width = this.canvas.width
      copy.height = this.canvas.height
      copy.getContext("2d")!.drawImage(this.canvas, 0, 0)
    }
    this.w = w
    this.h = h
    this.dpr = dpr
    this.canvas.width = Math.round(w * dpr)
    this.canvas.height = Math.round(h * dpr)
    if (copy) this.ctx.drawImage(copy, 0, 0, this.canvas.width, this.canvas.height)
    else this.prime()
  }

  private enter(phase: RevealPhase) {
    this.phase = phase
    this.phaseClock = 0
    this.laid = 0
    this.opts.onPhase(phase)
  }

  private tick = (now: number) => {
    // A hidden tab pauses rAF; the clock only counts painted frames, so nothing is skipped on return.
    const dt = Math.min(50, now - this.last)
    this.last = now
    this.phaseClock += dt
    const t = this.phaseClock
    if (this.opts.reduced) this.stepReduced(t)
    else this.step(t)
    if (this.phase !== "done") this.raf = requestAnimationFrame(this.tick)
  }

  private stepReduced(t: number) {
    if (this.phase === "underpainting" && this.sample && t >= REDUCED_MIN_MS) this.enter("varnishing")
    else if (this.phase === "varnishing" && t >= REDUCED_VARNISH_MS) this.enter("done")
  }

  private step(t: number) {
    switch (this.phase) {
      case "underpainting": {
        this.wash(Math.min(1, t / UNDER_MS), false)
        if (t >= UNDER_MS && this.spec) this.enter("blocking")
        break
      }
      case "blocking": {
        // A steady run of masses for the minimum, then a slow drip while the painting is still on its way.
        const target = t < BLOCK_MS ? Math.round(70 * (t / BLOCK_MS)) : 70 + Math.floor((t - BLOCK_MS) / 260)
        while (this.laid < Math.min(target, 220)) {
          this.block()
          this.laid++
        }
        if (t >= BLOCK_MS && this.sample) {
          this.brokenTotal = Math.min(7000, Math.round(1800 + (this.w * this.h) / 90))
          this.enter("broken")
        }
        break
      }
      case "broken": {
        const p = Math.min(1, t / BROKEN_MS)
        const target = Math.round(this.brokenTotal * (1 - Math.pow(1 - p, 1.5)))
        const end = Math.min(target, this.laid + 400)
        while (this.laid < end) {
          this.broken(this.laid / this.brokenTotal)
          this.laid++
        }
        if (p >= 1) this.enter("varnishing")
        break
      }
      case "varnishing": {
        if (t >= VARNISH_MS) this.enter("done")
        break
      }
    }
  }

  private identity() {
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    this.ctx.globalAlpha = 1
  }

  /** A primed canvas: the ground colour with a faint weave. */
  private prime() {
    const { ctx } = this
    this.identity()
    ctx.fillStyle = HEX.canvasGround
    ctx.fillRect(0, 0, this.w, this.h)
    const tile = document.createElement("canvas")
    tile.width = tile.height = 4
    const t = tile.getContext("2d")!
    t.fillStyle = "rgba(60,50,40,0.05)"
    t.fillRect(0, 0, 2, 1)
    t.fillRect(2, 2, 2, 1)
    t.fillRect(0, 1, 1, 2)
    t.fillRect(2, 3, 1, 1)
    const pattern = ctx.createPattern(tile, "repeat")
    if (pattern) {
      ctx.fillStyle = pattern
      ctx.fillRect(0, 0, this.w, this.h)
    }
  }

  private skyOf(c: RGB): RGB {
    const s = this.spec
    if (!s) return c
    let out = c
    if (s.weather === "fog") out = mix(out, [205, 205, 212], 0.45)
    if (s.weather === "haze") out = mix(out, [214, 210, 206], 0.25)
    if (s.weather === "rain") out = mix(out, [120, 128, 142], 0.28)
    const light = LIGHT[s.time]
    if (light.dim) out = mix(out, [25, 32, 60], light.dim)
    return out
  }

  private groundOf(c: RGB): RGB {
    const s = this.spec
    if (!s) return c
    let out = c
    if (s.season === "winter" || s.weather === "snow") out = mix(out, [232, 236, 244], s.weather === "snow" ? 0.55 : 0.2)
    if (s.season === "autumn") out = mix(out, [186, 118, 62], 0.15)
    if (s.weather === "fog") out = mix(out, [190, 190, 198], 0.4)
    if (s.weather === "rain") out = mix(out, [96, 104, 120], 0.25)
    const light = LIGHT[s.time]
    if (light.dim) out = mix(out, [18, 22, 44], light.dim)
    return out
  }

  private paletteColor(region: "sky" | "ground", x: number, y: number): RGB {
    if (!this.spec) return region === "sky" ? NEUTRAL_SKY : NEUTRAL_GROUND
    const p = PALETTES[this.spec.palette]
    const list = region === "sky" ? p.sky : p.ground
    let c = rgb(list[Math.floor(this.r() * list.length)])
    c = region === "sky" ? this.skyOf(c) : this.groundOf(c)
    const light = LIGHT[this.spec.time]
    const d = Math.hypot(x / this.w - light.x, (y / this.h - light.y) * 1.4)
    const glow = clamp(1 - d * 1.6, 0, 1) * (region === "sky" ? 0.55 : 0.3)
    return mix(c, rgb(light.tint), glow)
  }

  /** Underpainting: wide, thin horizontal sweeps that work down the canvas. */
  private wash(progress: number, all: boolean) {
    const { w, h } = this
    if (all) {
      this.identity()
      const g = this.ctx.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, css(mix(IMPRIMATURA, this.paletteColor("sky", w / 2, 0), 0.55)))
      g.addColorStop(this.horizon, css(mix(IMPRIMATURA, this.paletteColor("sky", w / 2, h * this.horizon), 0.45)))
      g.addColorStop(1, css(mix(IMPRIMATURA, this.paletteColor("ground", w / 2, h), 0.45)))
      this.ctx.fillStyle = g
      this.ctx.fillRect(0, 0, w, h)
      return
    }
    const target = Math.round(progress * 64)
    while (this.laid < target) {
      const band = this.laid / 64
      const y = (band + (this.r() - 0.5) * 0.12) * h
      const x = this.r() * w
      const region = y / h < this.horizon ? "sky" : "ground"
      const c = mix(IMPRIMATURA, this.paletteColor(region, x, y), this.spec ? 0.4 : 0.15)
      this.dab(x, y, w * (0.5 + this.r() * 0.4), h / 7, (this.r() - 0.5) * 0.12, c, 0.16)
      this.laid++
    }
  }

  /** Blocking in: a mass is a cluster of broad strokes of nearly one colour. */
  private block() {
    const { w, h } = this
    const x = this.r() * w
    const y = this.r() * h
    const region = y / h < this.horizon ? "sky" : "ground"
    const base = this.paletteColor(region, x, y)
    const size = Math.min(w, h) * (0.14 + this.r() * 0.14)
    const n = 4 + Math.floor(this.r() * 4)
    for (let i = 0; i < n; i++) {
      const c = mix(base, this.r() < 0.5 ? [255, 255, 255] : [0, 0, 0], this.r() * 0.08)
      this.dab(
        x + (this.r() - 0.5) * size,
        clamp(y + (this.r() - 0.5) * size * 0.5, region === "sky" ? 0 : this.horizon * h, region === "sky" ? this.horizon * h : h),
        size * (0.9 + this.r() * 0.6),
        size * 0.32,
        (this.r() - 0.5) * 0.35,
        c,
        0.5,
      )
    }
  }

  private at(u: number, v: number): RGB {
    const s = this.sample!
    const x = clamp(Math.floor(u * s.w), 0, s.w - 1)
    const y = clamp(Math.floor(v * s.h), 0, s.h - 1)
    const i = (y * s.w + x) * 4
    return [s.data[i], s.data[i + 1], s.data[i + 2]]
  }

  /** Broken colour: one stroke sampled from the finished image, laid along the edge it sits on. */
  private broken(p: number) {
    const { w, h } = this
    const u = this.r()
    const v = this.r()
    let c = this.at(u, v)
    const step = 1.5 / (this.sample?.w ?? 96)
    const lum = (k: RGB) => k[0] * 0.3 + k[1] * 0.59 + k[2] * 0.11
    const gx = lum(this.at(u + step, v)) - lum(this.at(u - step, v))
    const gy = lum(this.at(u, v + step)) - lum(this.at(u, v - step))
    const angle = Math.hypot(gx, gy) > 14 ? Math.atan2(gy, gx) + Math.PI / 2 + (this.r() - 0.5) * 0.4 : (this.r() - 0.5) * 0.6
    const jitter = 18
    c = [c[0] + (this.r() - 0.5) * jitter, c[1] + (this.r() - 0.5) * jitter, c[2] + (this.r() - 0.5) * jitter]
    // A few strokes carry the complementary fleck that makes the colour vibrate.
    if (this.spec && this.r() < 0.1) c = mix(c, rgb(PALETTES[this.spec.palette].accent), 0.3)
    const big = Math.min(w, h) / 14
    const small = Math.max(1.6, Math.min(w, h) / 150)
    const width = big + (small - big) * Math.pow(p, 0.6)
    this.dab(u * w, v * h, width * (2.2 + this.r() * 1.6), width, angle, c, 0.88)
  }

  /** One stroke: a tapered, slightly bowed blade of paint with a lighter drag line through it. */
  private dab(x: number, y: number, len: number, width: number, angle: number, c: RGB, alpha: number) {
    const { ctx, dpr } = this
    const cos = Math.cos(angle) * dpr
    const sin = Math.sin(angle) * dpr
    ctx.setTransform(cos, sin, -sin, cos, x * dpr, y * dpr)
    const hl = len / 2
    const hw = width / 2
    const bow = (this.r() - 0.5) * width * 0.6
    ctx.globalAlpha = alpha
    ctx.fillStyle = css(c)
    ctx.beginPath()
    ctx.moveTo(-hl, 0)
    ctx.quadraticCurveTo(-hl * 0.6, -hw + bow, 0, -hw * 0.95 + bow)
    ctx.quadraticCurveTo(hl * 0.7, -hw * 0.9 + bow, hl, -hw * 0.2)
    ctx.quadraticCurveTo(hl * 1.05, 0, hl, hw * 0.2)
    ctx.quadraticCurveTo(hl * 0.6, hw + bow, 0, hw * 0.9 + bow)
    ctx.quadraticCurveTo(-hl * 0.7, hw * 0.95 + bow, -hl, 0)
    ctx.fill()
    if (width > 3) {
      ctx.globalAlpha = alpha * 0.3
      ctx.strokeStyle = css(mix(c, [255, 255, 255], 0.25))
      ctx.lineWidth = Math.max(0.6, width * 0.12)
      ctx.beginPath()
      ctx.moveTo(-hl * 0.8, -hw * 0.3 + bow * 0.5)
      ctx.lineTo(hl * 0.8, -hw * 0.25 + bow * 0.5)
      ctx.stroke()
    }
  }
}
