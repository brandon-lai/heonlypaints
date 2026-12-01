import type { Scene, Subject } from "./scene"
import { pick, rng } from "./scene"

/**
 * Layer 5. The image prompt is built only from these fixed phrases, keyed by
 * validated enums. Nothing the visitor typed can reach this function's output,
 * and lib/prompt.test.ts proves it by checking every word against the allowlist.
 */

export const STYLE =
  "A photograph of an original Impressionist oil painting on canvas by Claude Monet, shot straight on so the painted canvas fills the whole image edge to edge. " +
  "Broken colour: short, separate strokes of unmixed pigment laid side by side. No black anywhere; shadows are blues, violets and greens. " +
  "Light and atmosphere are the subject; edges dissolve and nothing is crisply outlined. " +
  "Visible impasto with thick ridges of paint in the highlights, the canvas weave showing through thin passages, a slight varnish sheen under soft raking gallery light. " +
  "High-key plein-air light, even in fog or at night. Loose, unfinished-looking passages near the edges of the canvas."

export const NEGATIVE =
  "The canvas is unsigned and carries no lettering, letters, numbers, signature, watermark, logo or text of any kind. " +
  "No faces: any figures are tiny, distant, faceless dabs of paint. No nudity, no violence, no blood. " +
  "Not a digital illustration, not a 3D render, not glossy, no frame, no border, no wall."

const SUBJECT: Record<Subject, string> = {
  water_lilies: "a pond of floating water lilies seen from above, reflections of sky and willow in the water, no horizon",
  japanese_bridge: "a small arched wooden footbridge over a lily pond, dense green foliage and hanging willow around it",
  haystacks: "two large conical stacks of wheat in an open field, long shadows, a low line of trees and hills behind",
  poplars: "a row of tall slender poplar trees along a riverbank, their reflections in the water",
  cathedral: "the carved stone facade of a Gothic cathedral filling the canvas, dissolving in light",
  river_boats: "a wide river with small sailboats and rowboats, a far bank of trees and houses, reflections on the water",
  sea_cliffs: "tall chalk sea cliffs with a natural stone arch, the sea breaking below, a pebble beach",
  poppy_field: "a sloping meadow scattered with red poppies, a path through the grass, trees on the horizon",
  garden_path: "a garden path running between deep flower beds toward a house half hidden by flowers",
  train_station: "the inside of a glass-and-iron train station with a steam locomotive, clouds of steam rising into the roof",
  foggy_bridge: "a long bridge with many arches over a broad river, factory chimneys faint behind, boats below",
  snowy_village: "a small village of houses with snowy roofs along a country road, a wooden fence, bare trees",
}
const TIME: Record<Scene["time_of_day"], string> = {
  dawn: "at dawn, pale pink and lilac light, the sun just rising",
  morning: "in fresh morning light",
  midday: "in full midday sunlight, short shadows",
  afternoon: "in warm afternoon light",
  golden_hour: "at sunset, the light low and golden, long orange reflections",
  dusk: "at dusk, the light fading to violet and deep blue",
  night: "at night under moonlight, still painted in luminous blues and violets",
}
const WEATHER: Record<Scene["weather"], string> = {
  clear: "under a clear sky",
  haze: "in a soft summer haze",
  fog: "in thick fog that dissolves every form",
  rain: "in light rain, wet reflections everywhere",
  snow: "in falling snow, everything blanketed white and blue",
  wind: "on a windy day, clouds racing and leaves blowing",
}
const SEASON: Record<Scene["season"], string> = {
  spring: "in spring, fresh greens and blossom",
  summer: "in high summer, full foliage",
  autumn: "in autumn, russet and ochre leaves",
  winter: "in winter, bare branches",
}
const PALETTE: Record<Scene["palette"], string> = {
  blues_violets: "a palette of cool blues and violets",
  warm_golds: "a palette of warm golds and oranges",
  greens_pinks: "a palette of greens and pinks",
  grey_lavender: "a palette of soft greys and lavender",
}
const MOOD: Record<Scene["mood"], string> = {
  calm: "the mood is calm and still",
  melancholy: "the mood is quiet and melancholy",
  joyful: "the mood is joyful and bright",
  restless: "the mood is restless, with quick agitated strokes",
}
const FIGURES: Record<Scene["figures"], string> = {
  none: "no people",
  one_distant: "one tiny distant figure, faceless, a few strokes of paint",
  few_distant: "a few tiny distant figures, faceless, a few strokes of paint each",
}

export function imagePrompt(s: Scene) {
  const motif = s.motif === "none" ? "" : `Somewhere in the scene, a ${s.motif}, painted as loosely as everything else. `
  return [
    STYLE,
    `The scene: ${SUBJECT[s.subject]}, ${TIME[s.time_of_day]}, ${WEATHER[s.weather]}, ${SEASON[s.season]}. ${motif}${cap(PALETTE[s.palette])}; ${MOOD[s.mood]}. ${cap(FIGURES[s.figures])}.`,
    NEGATIVE,
  ].join("\n\n")
}

/** Monet's canvas proportions: near-square for the lily pond, upright for the cathedral. */
export function aspectFor(subject: Subject): { aspectRatio: `${number}:${number}`; w: number; h: number } {
  if (subject === "water_lilies") return { aspectRatio: "1:1", w: 1, h: 1 }
  if (subject === "cathedral") return { aspectRatio: "2:3", w: 2, h: 3 }
  if (subject === "poplars" || subject === "japanese_bridge") return { aspectRatio: "4:5", w: 4, h: 5 }
  return { aspectRatio: "4:3", w: 4, h: 3 }
}

// ---------------------------------------------------------------- placard

const YEARS: Record<Subject, [number, number]> = {
  water_lilies: [1897, 1926],
  japanese_bridge: [1899, 1924],
  haystacks: [1888, 1891],
  poplars: [1891, 1892],
  cathedral: [1892, 1894],
  river_boats: [1872, 1877],
  sea_cliffs: [1882, 1886],
  poppy_field: [1873, 1890],
  garden_path: [1900, 1902],
  train_station: [1876, 1878],
  foggy_bridge: [1899, 1904],
  snowy_village: [1868, 1880],
}

const SERIES: Record<Subject, string> = {
  water_lilies: "Water Lilies",
  japanese_bridge: "The Japanese Footbridge",
  haystacks: "Haystacks",
  poplars: "Poplars",
  cathedral: "The Cathedral",
  river_boats: "Boats on the River",
  sea_cliffs: "The Cliffs",
  poppy_field: "Poppy Field",
  garden_path: "The Garden Path",
  train_station: "The Station",
  foggy_bridge: "The Bridge",
  snowy_village: "The Village",
}

const WITH_MOTIF: Record<Subject, string[]> = {
  water_lilies: ["Water Lilies with {M}", "{M} among the Lilies"],
  japanese_bridge: ["{M} Beneath the Bridge", "The Footbridge and {M}"],
  haystacks: ["{M} among the Haystacks", "Haystacks with {M}"],
  poplars: ["{M} by the Poplars", "Poplars with {M}"],
  cathedral: ["{M} before the Cathedral", "The Cathedral and {M}"],
  river_boats: ["{M} on the River", "Boats and {M}"],
  sea_cliffs: ["{M} below the Cliffs", "The Cliffs and {M}"],
  poppy_field: ["{M} in the Poppies", "Poppy Field with {M}"],
  garden_path: ["{M} on the Garden Path", "The Garden and {M}"],
  train_station: ["{M} at the Station", "The Station with {M}"],
  foggy_bridge: ["{M} Beneath the Bridge", "{M} in the Fog"],
  snowy_village: ["{M} in the Snow", "The Village and {M}"],
}

function effect(s: Scene) {
  const weather: Partial<Record<Scene["weather"], string>> = { fog: "Fog Effect", haze: "Haze", rain: "Rain", snow: "Snow Effect", wind: "Wind Effect" }
  const time: Record<Scene["time_of_day"], string> = {
    dawn: "Dawn",
    morning: "Morning",
    midday: "Full Sunlight",
    afternoon: "Afternoon",
    golden_hour: "Sunset",
    dusk: "End of Day",
    night: "Night Effect",
  }
  const harmony: Record<Scene["palette"], string> = {
    blues_violets: "Harmony in Blue",
    warm_golds: "Harmony in Gold",
    greens_pinks: "Harmony in Green and Pink",
    grey_lavender: "Harmony in Grey",
  }
  return [weather[s.weather], time[s.time_of_day], `${time[s.time_of_day]}, ${cap(s.season)}`, harmony[s.palette]].filter(Boolean) as string[]
}

function titleCase(noun: string) {
  const small = new Set(["of", "and", "the", "a", "in", "on"])
  const words = noun.split(" ").map((w, i) => (i > 0 && small.has(w) ? w : w.replace(/(^|-)(\p{L})/gu, (_, d, c) => d + c.toUpperCase())))
  const plural = /s$/.test(noun) && !/(ss|us)$/.test(noun)
  return (plural ? "" : "The ") + words.join(" ")
}

export const TITLE_RE = /^[\p{L} ,'’-]{3,60}$/u

export function placardFor(s: Scene, seed: string) {
  const r = rng(`${seed}:placard`)
  const [lo, hi] = YEARS[s.subject]
  const year = lo + Math.floor(r() * (hi - lo + 1))
  let title: string
  if (s.motif !== "none" && r() < 0.8) {
    const m = titleCase(s.motif)
    title = pick(WITH_MOTIF[s.subject], r).replace(/^\{M\}/, m).replace("{M}", m.replace(/^The /, "a "))
  } else {
    title = `${SERIES[s.subject]}, ${pick(effect(s), r)}`
  }
  title = title.replace(/ a ([aeiou])/i, " an $1")
  return { title: TITLE_RE.test(title) ? title : `${SERIES[s.subject]}, ${effect(s)[0]}`, year }
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}
