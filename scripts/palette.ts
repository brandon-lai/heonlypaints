// Generates the two ramps in DESIGN.md and measures the pairs the UI uses.
// Run: npx tsx scripts/palette.ts
import { clampChroma, formatHex, wcagContrast, type Oklch } from "culori"

type Step = [name: string, l: number, c: number]
const ramp = (hue: number, steps: Step[]) =>
  Object.fromEntries(steps.map(([n, l, c]) => [n, clampChroma({ mode: "oklch", l, c, h: hue } as Oklch, "oklch")]))

// Slate: the Orsay wall. Near-neutral at the paper end, chroma rising toward the wall.
const slate = ramp(250, [
  ["25", 0.99, 0.003], ["50", 0.975, 0.005], ["100", 0.948, 0.007], ["150", 0.918, 0.009], ["200", 0.875, 0.012],
  ["300", 0.79, 0.016], ["400", 0.69, 0.02], ["500", 0.58, 0.024], ["600", 0.48, 0.027], ["700", 0.395, 0.03],
  ["750", 0.345, 0.031], ["800", 0.305, 0.031], ["850", 0.27, 0.03], ["900", 0.235, 0.026], ["950", 0.19, 0.02],
])
// Gilt: frame leaf. Chroma peaks mid-ramp at a share of what hue 85 can reach.
const gilt = ramp(85, [
  ["100", 0.95, 0.035], ["200", 0.89, 0.075], ["300", 0.82, 0.11], ["400", 0.74, 0.125], ["500", 0.65, 0.12],
  ["600", 0.55, 0.105], ["700", 0.46, 0.085], ["800", 0.37, 0.06],
])

const fmt = (c: Oklch) => `oklch(${c.l.toFixed(3)} ${c.c.toFixed(3)} ${Math.round(c.h ?? 0)})`
for (const [name, r] of [["slate", slate], ["gilt", gilt]] as const) {
  for (const [k, v] of Object.entries(r)) console.log(`--${name}-${k}: ${fmt(v)}; /* ${formatHex(v)} */`)
}

const pairs: [string, Oklch, Oklch, number][] = [
  ["chat text on paper", slate["950"], slate["50"], 4.5],
  ["chat muted on paper", slate["600"], slate["50"], 4.5],
  ["chat muted on composer", slate["600"], slate["25"], 4.5],
  ["chat text on user bubble", slate["950"], slate["150"], 4.5],
  ["chat muted on user bubble", slate["600"], slate["150"], 4.5],
  ["send icon on slate-900", slate["50"], slate["900"], 3],
  ["chat focus ring gilt-600 on paper", gilt["600"], slate["50"], 3],
  ["chat composer edge slate-300 on paper", slate["300"], slate["50"], 1],
  ["wall text", slate["100"], slate["850"], 4.5],
  ["wall muted", slate["400"], slate["850"], 4.5],
  ["wall muted on spotlight", slate["400"], slate["750"], 4.5],
  ["wall muted300 on spotlight", slate["300"], slate["750"], 4.5],
  ["share text on gilt-300", slate["950"], gilt["300"], 4.5],
  ["share text on gilt-200 hover", slate["950"], gilt["200"], 4.5],
  ["gilt-300 fill vs wall (3:1 boundary)", gilt["300"], slate["850"], 3],
  ["gallery focus gilt-300 on wall", gilt["300"], slate["850"], 3],
  ["placard ink on label", slate["900"], slate["50"], 4.5],
  ["placard muted on label", slate["600"], slate["50"], 4.5],
  ["ghost button text on wall-hover 750", slate["100"], slate["750"], 4.5],
  ["gilt link on wall", gilt["300"], slate["850"], 4.5],
]
console.log("")
for (const [n, fg, bg, min] of pairs) {
  const r = wcagContrast(fg, bg)
  console.log(`${r >= min ? "ok  " : "FAIL"} ${r.toFixed(2).padStart(6)}  ${n}`)
}
