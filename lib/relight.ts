import "server-only"

import { readFile } from "node:fs/promises"
import path from "node:path"

import sharp, { type OverlayOptions } from "sharp"

import type { ArchiveCanvas } from "./archive"
import type { Scene } from "./scene"
import { rng } from "./scene"

/**
 * Monet painted the same haystacks under twenty different lights. Without an
 * image model, he does the same with his archive: the canvas is regraded for
 * the scene's hour, weather, season and palette, then given a fresh layer of
 * canvas weave and raking gallery light. Deterministic for a given seed.
 */

type Grade = { brightness: number; saturation: number; hue: number; wash?: [string, number, Blend]; lift?: [string, number] }
type Blend = "soft-light" | "multiply" | "screen" | "overlay"

const TIME: Record<Scene["time_of_day"], Grade> = {
  dawn: { brightness: 0.98, saturation: 0.95, hue: 0, wash: ["#f2b6c8", 0.32, "soft-light"] },
  morning: { brightness: 0.98, saturation: 1, hue: 0, wash: ["#cfe3f0", 0.22, "soft-light"] },
  midday: { brightness: 0.98, saturation: 0.95, hue: 0, wash: ["#fff4d8", 0.18, "soft-light"] },
  afternoon: { brightness: 0.97, saturation: 1.05, hue: 0, wash: ["#f4d79a", 0.22, "soft-light"] },
  golden_hour: { brightness: 0.95, saturation: 1.15, hue: -6, wash: ["#f0a24a", 0.42, "soft-light"] },
  dusk: { brightness: 0.9, saturation: 0.95, hue: 0, wash: ["#6c5aa8", 0.45, "soft-light"] },
  // Monet's nocturnes stay high-key: blue, not black.
  night: { brightness: 0.8, saturation: 0.85, hue: 0, wash: ["#2f4f9a", 0.4, "multiply"], lift: ["#a9b8e8", 0.12] },
}
const SEASON: Record<Scene["season"], Partial<Grade>> = {
  spring: { saturation: 1.04, hue: 4 },
  summer: { saturation: 1.08 },
  autumn: { saturation: 1.04, hue: -10 },
  winter: { saturation: 0.78, hue: 0 },
}
const PALETTE: Record<Scene["palette"], [string, number]> = {
  blues_violets: ["#6a74d8", 0.3],
  warm_golds: ["#e8a63c", 0.3],
  greens_pinks: ["#e89ab8", 0.24],
  grey_lavender: ["#b8aed0", 0.34],
}

// libvips applies soft-light, overlay and multiply to a translucent layer's
// premultiplied colour, so a 55% grey overlay that should be neutral darkened
// every painting by a fifth. Flattening each layer onto its blend's neutral
// colour first is exact for these modes (each is linear in the top colour), and
// leaves nothing translucent for libvips to get wrong.
const NEUTRAL: Record<Blend | "over", string | null> = {
  "soft-light": "#808080",
  overlay: "#808080",
  multiply: "#ffffff",
  screen: "#000000",
  over: null,
}

async function flattenLayers(layers: OverlayOptions[], w: number, h: number): Promise<OverlayOptions[]> {
  return Promise.all(
    layers.map(async (layer) => {
      const background = NEUTRAL[(layer.blend ?? "over") as Blend | "over"]
      if (!background) return layer
      const data = await sharp(layer.input as Buffer).resize(w, h).flatten({ background }).raw().toBuffer()
      return { input: data, raw: { width: w, height: h, channels: 3 }, blend: layer.blend } satisfies OverlayOptions
    }),
  )
}

function svg(w: number, h: number, body: string) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`)
}
const rect = (w: number, h: number, fill: string, opacity: number) => svg(w, h, `<rect width="${w}" height="${h}" fill="${fill}" fill-opacity="${opacity}"/>`)

function weatherLayers(scene: Scene, w: number, h: number, r: () => number): OverlayOptions[] {
  const out: OverlayOptions[] = []
  if (scene.weather === "fog" || scene.weather === "haze") {
    const strong = scene.weather === "fog"
    out.push({
      input: svg(w, h, `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9d3e6" stop-opacity="${strong ? 0.44 : 0.2}"/><stop offset="0.7" stop-color="#cfc8de" stop-opacity="${strong ? 0.34 : 0.13}"/><stop offset="1" stop-color="#bdb6cf" stop-opacity="${strong ? 0.22 : 0.08}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/>`),
      blend: "screen",
    })
  }
  if (scene.weather === "rain") {
    let strokes = ""
    for (let i = 0; i < 520; i++) {
      const x = r() * w, y = r() * h, len = 10 + r() * 26
      strokes += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x - len * 0.28).toFixed(1)}" y2="${(y + len).toFixed(1)}" stroke="#dfe8f5" stroke-opacity="${(0.12 + r() * 0.22).toFixed(2)}" stroke-width="${(1 + r() * 1.6).toFixed(1)}" stroke-linecap="round"/>`
    }
    out.push({ input: rect(w, h, "#5d6f8f", 0.28), blend: "multiply" }, { input: svg(w, h, strokes), blend: "screen" })
  }
  if (scene.weather === "snow") {
    // Soft, blurred flecks of lead white rather than crisp dots, which read as digital confetti.
    let dabs = ""
    for (let i = 0; i < 380; i++) {
      const x = r() * w, y = r() * h, rx = 2.4 + r() * 4.2
      dabs += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${(rx * (0.45 + r() * 0.35)).toFixed(1)}" transform="rotate(${Math.round(r() * 180)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${r() < 0.7 ? "#f1eff7" : "#d9def0"}" fill-opacity="${(0.18 + r() * 0.3).toFixed(2)}"/>`
    }
    const ground = `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0.45" stop-color="#eef0f8" stop-opacity="0"/><stop offset="1" stop-color="#eef0f8" stop-opacity="0.34"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#s)"/>`
    out.push(
      { input: rect(w, h, "#e9edf8", 0.1), blend: "screen" },
      { input: svg(w, h, ground), blend: "screen" },
      { input: svg(w, h, `<defs><filter id="b"><feGaussianBlur stdDeviation="1.4"/></filter></defs><g filter="url(#b)">${dabs}</g>`) },
    )
  }
  if (scene.weather === "wind") {
    let streaks = ""
    for (let i = 0; i < 160; i++) {
      const x = r() * w, y = r() * h * 0.6, len = 40 + r() * 90
      streaks += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q ${(len / 2).toFixed(0)} ${(-6 - r() * 8).toFixed(0)} ${len.toFixed(0)} ${(r() * 6).toFixed(0)}" stroke="#f3f1f8" stroke-opacity="${(0.08 + r() * 0.12).toFixed(2)}" stroke-width="${(2 + r() * 3).toFixed(1)}" fill="none" stroke-linecap="round"/>`
    }
    out.push({ input: svg(w, h, streaks), blend: "screen" })
  }
  return out
}

/** Canvas weave and raking light: what sells "a photograph of a real canvas". */
function surfaceLayers(w: number, h: number): OverlayOptions[] {
  const weave = svg(
    w,
    h,
    `<defs><pattern id="p" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#808080"/><rect width="4" height="1.2" fill="#9a9a9a"/><rect width="1.2" height="4" fill="#6c6c6c"/></pattern></defs><rect width="${w}" height="${h}" fill="url(#p)" fill-opacity="0.55"/>`,
  )
  const raking = svg(
    w,
    h,
    `<defs><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6e6" stop-opacity="0.5"/><stop offset="0.55" stop-color="#808080" stop-opacity="0"/><stop offset="1" stop-color="#20202c" stop-opacity="0.45"/></linearGradient><radialGradient id="v" cx="0.5" cy="0.5" r="0.75"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#1b1a2a" stop-opacity="0.35"/></radialGradient></defs><rect width="${w}" height="${h}" fill="url(#r)"/><rect width="${w}" height="${h}" fill="url(#v)"/>`,
  )
  return [
    { input: weave, blend: "overlay" },
    { input: raking, blend: "soft-light" },
  ]
}

export async function readArchive(canvas: ArchiveCanvas) {
  return readFile(path.join(process.cwd(), "public", "archive", `${canvas.key}.jpg`))
}

export async function relight(canvas: ArchiveCanvas, scene: Scene, seed: string): Promise<{ bytes: Buffer; w: number; h: number }> {
  const src = await readArchive(canvas)
  const r = rng(`${seed}:relight`)
  const t = TIME[scene.time_of_day]
  const s = SEASON[scene.season]
  const [paletteColour, paletteAmount] = PALETTE[scene.palette]
  const { w, h } = canvas

  const graded = await sharp(src)
    .modulate({
      brightness: t.brightness,
      saturation: t.saturation * (s.saturation ?? 1) * (scene.palette === "grey_lavender" ? 0.82 : 1),
      hue: Math.round(t.hue + (s.hue ?? 0) + (r() - 0.5) * 6),
    })
    .blur(scene.weather === "fog" ? 1.4 : scene.weather === "haze" ? 0.7 : undefined)
    .toBuffer()

  const layers: OverlayOptions[] = []
  if (t.wash) layers.push({ input: rect(w, h, t.wash[0], t.wash[1]), blend: t.wash[2] })
  if (t.lift) layers.push({ input: rect(w, h, t.lift[0], t.lift[1]), blend: "screen" })
  layers.push({ input: rect(w, h, paletteColour, paletteAmount), blend: "soft-light" })
  if (scene.season === "winter") layers.push({ input: rect(w, h, "#9fb2d8", 0.22), blend: "soft-light" })
  layers.push(...weatherLayers(scene, w, h, r), ...surfaceLayers(w, h))

  const bytes = await sharp(graded).resize(w, h).composite(await flattenLayers(layers, w, h)).jpeg({ quality: 84, progressive: true, mozjpeg: true }).toBuffer()
  return { bytes, w, h }
}
