import { MOTIFS } from "./motifs"
import {
  type Mood,
  type Palette,
  type Scene,
  type Season,
  type Subject,
  type TimeOfDay,
  type Weather,
  FIGURES,
  MOODS,
  PALETTES,
  SEASONS,
  SUBJECTS,
  TIMES,
  WEATHERS,
  harmonize,
  pick,
  rng,
} from "./scene"

/**
 * The deterministic interpreter. It reads the question as a bag of words and
 * maps it onto the enums, with a seeded hash for whatever the words do not
 * decide. It has no model to inject, so it is also the fallback for the LLM.
 */

type Table<K extends string> = Record<K, string>

const SUBJECT_WORDS: Table<Subject> = {
  haystacks: "tax taxes money finance budget salary pay rent invest investing stock stocks crypto bitcoin economy rich poor price cost bill bills harvest farm farming wheat",
  water_lilies: "calm meditate meditation peace peaceful sleep relax relaxing anxiety stress stressed mental therapy mindful mindfulness breathe pond lily",
  japanese_bridge: "love relationship date dating marriage married wedding friend friends friendship connect connection crush partner girlfriend boyfriend wife husband japan bridge",
  poplars: "career grow growth goal goals future plan plans tall climb promotion ambition success successful tree trees",
  cathedral: "god faith religion church meaning purpose life philosophy truth history why exist existence soul",
  river_boats: "travel trip vacation holiday move moving boat boats sail weekend river paris",
  sea_cliffs: "risk courage brave quit quitting fear afraid scared adventure jump leap ocean sea beach",
  poppy_field: "happy happiness joy birthday party celebrate celebration kids children family flower flowers summer",
  garden_path: "health healthy diet exercise lost path direction advice help how center div layout css design garden",
  train_station: "code coding program programming bug debug deploy computer ai tech work office email meeting deadline commute train job javascript react python useeffect api server",
  foggy_bridge: "confused confusion unclear uncertain doubt sad lonely grief london fog foggy anxious worry worried",
  snowy_village: "cold winter christmas home cozy alone quiet snow snowing december",
}
const TIME_WORDS: Table<TimeOfDay> = {
  dawn: "early start beginning begin new wake waking alarm sunrise first",
  morning: "coffee breakfast morning today monday commute",
  midday: "lunch noon hungry",
  afternoon: "afternoon nap tea weekend",
  golden_hour: "sunset evening wine dinner romantic love gold golden",
  dusk: "end ending tired late finish quit goodbye last",
  night: "night sleep insomnia dream dreams moon star stars midnight 3am dark",
}
const WEATHER_WORDS: Table<Weather> = {
  clear: "sunny sun clear happy bright",
  haze: "tired vague maybe hazy hungover",
  fog: "confused unclear lost uncertain doubt fog foggy understand",
  rain: "sad cry crying rain rainy wet tears breakup",
  snow: "snow snowing christmas frozen freezing",
  wind: "change chaos busy stress stressed anxious restless hurry urgent wind windy",
}
const SEASON_WORDS: Table<Season> = {
  spring: "new start begin grow baby spring easter april may",
  summer: "vacation beach hot summer holiday swim july august",
  autumn: "fall autumn school leaves halloween harvest tax taxes october september",
  winter: "christmas cold winter snow december january",
}
const PALETTE_WORDS: Table<Palette> = {
  blues_violets: "sad night calm cold blue ocean sea sleep",
  warm_golds: "money happy sunset gold golden rich warm wheat",
  greens_pinks: "love spring garden health healthy green pink grow",
  grey_lavender: "fog confused tired grief grey gray lonely doubt",
}
const MOOD_WORDS: Table<Mood> = {
  calm: "relax relaxing sleep peace calm meditate quiet slow gentle",
  melancholy: "sad lonely grief miss missing breakup cry tired lost alone",
  joyful: "happy birthday love party win celebrate fun excited joy yay",
  restless: "bug error deadline stress anxious urgent help why fix broken fast hurry crash fail failing",
}

function index<K extends string>(table: Table<K>) {
  const map = new Map<string, K[]>()
  for (const [k, words] of Object.entries(table) as [K, string][])
    for (const w of words.split(/\s+/)) map.set(w, [...(map.get(w) ?? []), k])
  return map
}
const IDX = {
  subject: index(SUBJECT_WORDS),
  time: index(TIME_WORDS),
  weather: index(WEATHER_WORDS),
  season: index(SEASON_WORDS),
  palette: index(PALETTE_WORDS),
  mood: index(MOOD_WORDS),
}
const MOTIF_IDX = new Map<string, string[]>()
for (const m of MOTIFS) for (const k of m.keywords) MOTIF_IDX.set(k, [...(MOTIF_IDX.get(k) ?? []), m.name])

export function tokens(text: string) {
  const words = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1)
  const out = new Set<string>()
  for (const w of words) {
    out.add(w)
    for (const suffix of ["ies", "es", "s", "ing", "ed", "ly"]) {
      if (w.length > suffix.length + 2 && w.endsWith(suffix)) out.add(w.slice(0, -suffix.length) + (suffix === "ies" ? "y" : ""))
    }
  }
  return [...out]
}

/** Most-voted value wins; ties and silence fall to the seeded hash. */
function vote<K extends string>(words: string[], idx: Map<string, K[]>, all: readonly K[], r: () => number): K {
  const counts = new Map<K, number>()
  for (const w of words) for (const k of idx.get(w) ?? []) counts.set(k, (counts.get(k) ?? 0) + 1)
  if (counts.size === 0) return pick(all, r)
  const best = Math.max(...counts.values())
  return pick([...counts].filter(([, n]) => n === best).map(([k]) => k), r)
}

export function interpretDeterministic(question: string, seed: string): Scene {
  const r = rng(seed)
  const words = tokens(question)
  const motifHits = words.flatMap((w) => MOTIF_IDX.get(w) ?? [])
  // Rank motifs by how many question words point at them, so "coffee cup"
  // beats a single passing match.
  const tally = new Map<string, number>()
  for (const m of motifHits) tally.set(m, (tally.get(m) ?? 0) + 1)
  const best = Math.max(0, ...tally.values())
  const motif = best ? pick([...tally].filter(([, n]) => n === best).map(([m]) => m), r) : "none"

  return harmonize({
    subject: vote(words, IDX.subject, SUBJECTS, r),
    motif,
    time_of_day: vote(words, IDX.time, TIMES, r),
    weather: vote(words, IDX.weather, ["clear", "clear", "clear", ...WEATHERS], r),
    season: vote(words, IDX.season, SEASONS, r),
    palette: vote(words, IDX.palette, PALETTES, r),
    mood: vote(words, IDX.mood, MOODS, r),
    figures: pick([...FIGURES, "none", "none"], r),
  })
}
