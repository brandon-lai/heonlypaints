import { z } from "zod"

import { MOTIFS } from "./motifs"

export const SUBJECTS = [
  "water_lilies",
  "japanese_bridge",
  "haystacks",
  "poplars",
  "cathedral",
  "river_boats",
  "sea_cliffs",
  "poppy_field",
  "garden_path",
  "train_station",
  "foggy_bridge",
  "snowy_village",
] as const
export const TIMES = ["dawn", "morning", "midday", "afternoon", "golden_hour", "dusk", "night"] as const
export const WEATHERS = ["clear", "haze", "fog", "rain", "snow", "wind"] as const
export const SEASONS = ["spring", "summer", "autumn", "winter"] as const
export const PALETTES = ["blues_violets", "warm_golds", "greens_pinks", "grey_lavender"] as const
export const MOODS = ["calm", "melancholy", "joyful", "restless"] as const
export const FIGURES = ["none", "one_distant", "few_distant"] as const

export type Subject = (typeof SUBJECTS)[number]
export type TimeOfDay = (typeof TIMES)[number]
export type Weather = (typeof WEATHERS)[number]
export type Season = (typeof SEASONS)[number]
export type Palette = (typeof PALETTES)[number]
export type Mood = (typeof MOODS)[number]
export type Figures = (typeof FIGURES)[number]

export const MOTIF_NAMES = MOTIFS.map((m) => m.name) as [string, ...string[]]
const MOTIF_SET = new Set<string>(MOTIF_NAMES)

/** The whole trust boundary: every field is an enum, motif included. */
export const sceneSchema = z
  .object({
    subject: z.enum(SUBJECTS),
    motif: z.enum(["none", ...MOTIF_NAMES]),
    time_of_day: z.enum(TIMES),
    weather: z.enum(WEATHERS),
    season: z.enum(SEASONS),
    palette: z.enum(PALETTES),
    mood: z.enum(MOODS),
    figures: z.enum(FIGURES),
  })
  .strict()

export type Scene = z.infer<typeof sceneSchema>

export const SUBJECT_LABEL: Record<Subject, string> = {
  water_lilies: "water lilies",
  japanese_bridge: "Japanese bridge",
  haystacks: "haystacks",
  poplars: "poplars",
  cathedral: "cathedral facade",
  river_boats: "river with boats",
  sea_cliffs: "sea cliffs",
  poppy_field: "poppy field",
  garden_path: "garden path",
  train_station: "train station",
  foggy_bridge: "foggy bridge over a river",
  snowy_village: "snowy village",
}

const PLURAL = new Set<Subject>(["water_lilies", "haystacks", "poplars", "sea_cliffs"])
const TIME_PHRASE: Record<TimeOfDay, string> = {
  dawn: "at dawn",
  morning: "in the morning",
  midday: "at midday",
  afternoon: "in the afternoon",
  golden_hour: "in low golden light",
  dusk: "at dusk",
  night: "at night",
}
const WEATHER_PHRASE: Record<Weather, string | null> = { clear: null, haze: "in haze", fog: "in fog", rain: "in rain", snow: "in snow", wind: "on a windy day" }

/** Alt text for a painting of this scene. */
export function describeScene(s: Scene) {
  const subject = `${PLURAL.has(s.subject) ? "" : "a "}${SUBJECT_LABEL[s.subject]}`
  const weather = s.subject === "foggy_bridge" && s.weather === "fog" ? null : s.subject === "snowy_village" && s.weather === "snow" ? null : WEATHER_PHRASE[s.weather]
  return `An Impressionist oil painting of ${subject} ${TIME_PHRASE[s.time_of_day]}${weather ? `, ${weather}` : ""}.`
}

/** Snow outside winter reads as a mistake, so the season wins. */
export function harmonize(scene: Scene): Scene {
  const s = { ...scene }
  if (s.weather === "snow" && s.season !== "winter") s.season = "winter"
  if (s.subject === "snowy_village") s.season = "winter"
  if (s.subject === "poppy_field" && s.season === "winter") s.season = "summer"
  if (s.subject === "poppy_field" && s.weather === "snow") s.weather = "clear"
  return s
}

/**
 * Layer 4. Anything that is not exactly an allowlisted value is replaced, so a
 * tricked interpreter can at most choose which safe painting it gets.
 */
export function validateScene(input: unknown, seed: string): { scene: Scene; repaired: boolean } {
  const parsed = sceneSchema.safeParse(input)
  if (parsed.success && (parsed.data.motif === "none" || MOTIF_SET.has(parsed.data.motif))) {
    return { scene: harmonize(parsed.data), repaired: false }
  }
  return { scene: randomScene(seed), repaired: true }
}

export function randomScene(seed: string): Scene {
  const r = rng(seed)
  return harmonize({
    subject: pick(SUBJECTS, r),
    motif: "none",
    time_of_day: pick(TIMES, r),
    weather: pick(["clear", "clear", "haze", "fog", "wind"] as const, r),
    season: pick(SEASONS, r),
    palette: pick(PALETTES, r),
    mood: pick(MOODS, r),
    figures: pick(["none", "none", "one_distant"] as const, r),
  })
}

/** Cache key for reusing a render under load. */
export function sceneKey(s: Scene) {
  return [s.subject, s.motif, s.time_of_day, s.weather, s.season, s.palette, s.figures].join(".")
}

// Small seeded PRNG (mulberry32 over an FNV-1a string hash) shared by every module.
export function hash32(str: string) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
export function rng(seed: string) {
  let a = hash32(seed) || 1
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function pick<T>(list: readonly T[], r: () => number): T {
  return list[Math.floor(r() * list.length) % list.length]
}
