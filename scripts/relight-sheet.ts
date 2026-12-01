// Renders a contact sheet of relit archive canvases so the grading can be judged by eye.
import { writeFileSync } from "node:fs"
import sharp, { type OverlayOptions } from "sharp"
import { ARCHIVE } from "../lib/archive"
import { relight } from "../lib/relight"
import type { Scene } from "../lib/scene"

async function main() {
  const specs: [string, Partial<Scene>][] = [
    ["haystacks", { time_of_day: "golden_hour", weather: "clear", season: "autumn", palette: "warm_golds" }],
    ["haystacks", { time_of_day: "dusk", weather: "snow", season: "winter", palette: "blues_violets" }],
    ["foggy-bridge", { time_of_day: "morning", weather: "fog", season: "autumn", palette: "grey_lavender" }],
    ["japanese-bridge", { time_of_day: "night", weather: "clear", season: "summer", palette: "blues_violets" }],
    ["poppy-field", { time_of_day: "dawn", weather: "rain", season: "spring", palette: "greens_pinks" }],
    ["cathedral", { time_of_day: "midday", weather: "haze", season: "summer", palette: "warm_golds" }],
    ["water-lilies", { time_of_day: "afternoon", weather: "wind", season: "spring", palette: "greens_pinks" }],
    ["train-station", { time_of_day: "dusk", weather: "fog", season: "winter", palette: "grey_lavender" }],
  ]
  const cell = 420
  const tiles: OverlayOptions[] = []
  for (const [i, [key, s]] of specs.entries()) {
    const canvas = ARCHIVE.find((c) => c.key === key)!
    const scene = { subject: canvas.subject, motif: "none", mood: "calm", figures: "none", ...s } as Scene
    const { bytes } = await relight(canvas, scene, `sheet${i}`)
    const t = await sharp(bytes).resize(cell, cell, { fit: "inside" }).toBuffer()
    tiles.push({ input: t, left: (i % 4) * (cell + 10), top: Math.floor(i / 4) * (cell + 10) })
  }
  const out = await sharp({ create: { width: 4 * (cell + 10), height: 2 * (cell + 10), channels: 3, background: "#e8e8ec" } }).composite(tiles).png().toBuffer()
  writeFileSync("/tmp/relight-sheet.png", out)
  console.log("ok")
}
main()
