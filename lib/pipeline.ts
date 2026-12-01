import "server-only"

import sharp from "sharp"

import { aiAvailable, checkImage, imageCost, interpretWithAI, moderateWithAI, noteAiError, paintWithAI, TEXT_COST_ESTIMATE, type OutputCheck } from "./ai"
import { ARCHIVE, archiveByKey, canvasesFor, type ArchiveCanvas } from "./archive"
import { interpretDeterministic } from "./interpret"
import { canSave, checkLimits, noteAttempt, noteSave, noteSpend } from "./limits"
import { LIMIT_LINES, NAP_LINES, lineFor } from "./lines"
import { displayVerdict, moderateDeterministic, salonEligible, sanitize, type DisplayVerdict } from "./moderate"
import { placardFor } from "./prompt"
import { relight } from "./relight"
import { describeScene, hash32, pick, randomScene, rng, sceneKey, validateScene, type Scene } from "./scene"
import { DRYING } from "./constants"
import { addToSalon, hasStorage, newId, readSalon, savePainting, type PaintingRecord, type SalonEntry, type Source } from "./store"

export type Painting = {
  id: string | null
  src: string
  w: number
  h: number
  title: string
  year: string
  /** Describes the canvas for people who can't see it. */
  alt: string
  question: string | null
  line: string
  credit: string | null
  shareable: boolean
  notice: string | null
}

export type PaintEvent =
  | { type: "line"; text: string }
  | { type: "spec"; palette: Scene["palette"]; time: Scene["time_of_day"]; weather: Scene["weather"]; season: Scene["season"] }
  | { type: "stage"; stage: "sketching" | "blocking" | "painting" | "varnishing" }
  | { type: "done"; painting: Painting }
  | { type: "limited"; text: string; retryInMinutes: number }
  | { type: "napping"; text: string; salon: SalonEntry[] }
  | { type: "error"; reason: "empty" | "too_long" | "server" }

export { DRYING }

export function creditFor(canvas: ArchiveCanvas, relit: boolean) {
  return `${relit ? "Studio archive, relit for this question: after" : "From the studio archive:"} ${canvas.title}, ${canvas.date}. ${canvas.collection}. ${canvas.license}.`
}

function pickCanvas(scene: Scene, seed: string) {
  const list = canvasesFor(scene.subject)
  return list.length ? pick(list, rng(`${seed}:canvas`)) : ARCHIVE[hash32(seed) % ARCHIVE.length]
}

// The PRD's render cache: a spec painted once on this instance is not paid for again.
const g = globalThis as unknown as { __hopRenders?: Map<string, { jpeg: Buffer; w: number; h: number; model: string }> }
const renders = (g.__hopRenders ??= new Map())

async function toJpeg(bytes: Uint8Array) {
  const img = sharp(bytes).rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
  const jpeg = await img.jpeg({ quality: 86, progressive: true, mozjpeg: true }).toBuffer()
  const meta = await sharp(jpeg).metadata()
  return { jpeg, w: meta.width ?? 1200, h: meta.height ?? 900 }
}

type Context = { ipHash: string; deviceHash: string }

export async function* paint(raw: unknown, ctx: Context): AsyncGenerator<PaintEvent> {
  const started = Date.now()
  // Layer 1: the input gate.
  const gate = sanitize(raw)
  if (!gate.ok) {
    yield { type: "error", reason: gate.reason }
    return
  }
  const text = gate.text
  const id = newId()
  const det = moderateDeterministic(text)
  const quick = interpretDeterministic(text, id)
  const useAI = aiAvailable()

  const limit = checkLimits(ctx.ipHash, ctx.deviceHash, useAI ? imageCost() + 3 * TEXT_COST_ESTIMATE : 0)
  if (!limit.ok) {
    if (limit.reason === "limited") yield { type: "limited", text: pick(LIMIT_LINES, rng(id)), retryInMinutes: limit.retryInMinutes }
    // The PRD's napping mode shows the gallery instead of a dead end.
    else yield { type: "napping", text: pick(NAP_LINES, rng(id)), salon: (await readSalon().catch(() => [])).slice(0, 3) }
    return
  }
  noteAttempt(ctx.ipHash, ctx.deviceHash)

  // The line never depends on the question beyond a mood, so it can go first.
  const line = lineFor(quick.mood, id)
  yield { type: "line", text: line }
  yield { type: "stage", stage: "sketching" }

  // Layers 2 and 3 run side by side. A model can add a flag, never remove one.
  let aiMod: Awaited<ReturnType<typeof moderateWithAI>> | null = null
  let aiScene: unknown = null
  if (useAI && !det.flagged) {
    const [m, s] = await Promise.allSettled([moderateWithAI(text), interpretWithAI(text)])
    if (m.status === "fulfilled") aiMod = m.value
    else noteAiError(m.reason)
    if (s.status === "fulfilled") aiScene = s.value
    else noteAiError(s.reason)
    noteSpend(2 * TEXT_COST_ESTIMATE)
  }
  const flagged = det.flagged || Boolean(aiMod?.flagged)

  // Layer 4: only allowlisted values survive. A flagged question gets an
  // ordinary painting of something else, indistinguishable from any other.
  const scene = flagged ? randomScene(`${id}:flagged`) : validateScene(aiScene ?? quick, id).scene
  yield { type: "spec", palette: scene.palette, time: scene.time_of_day, weather: scene.weather, season: scene.season }
  yield { type: "stage", stage: "blocking" }

  let image: { jpeg: Buffer; w: number; h: number } | null = null
  let source: Source | null = null
  let check: OutputCheck | null = null
  let failed = false

  // Layer 5 lives in paintWithAI: the image model only ever sees the template.
  if (useAI && aiAvailable()) {
    yield { type: "stage", stage: "painting" }
    const key = sceneKey(scene)
    const hit = renders.get(key)
    if (hit) {
      image = hit
      source = { kind: "ai", model: hit.model }
    } else {
      try {
        const out = await paintWithAI(scene)
        noteSpend(imageCost(out.model))
        // Layer 6: the output check fails closed.
        const verdict = await checkImage(out.bytes, out.mediaType)
        noteSpend(TEXT_COST_ESTIMATE)
        check = verdict.verdict
        if (verdict.pass) {
          image = await toJpeg(out.bytes)
          source = { kind: "ai", model: out.model }
          renders.set(key, { ...image, model: out.model })
          if (renders.size > 200) renders.delete(renders.keys().next().value!)
        } else failed = true
      } catch (err) {
        noteAiError(err)
        // A billing or auth refusal means the studio is in archive mode, not that
        // this painting failed.
        if (aiAvailable()) failed = true
      }
    }
  }

  let canvas: ArchiveCanvas | null = null
  if (!image && !failed) {
    yield { type: "stage", stage: "painting" }
    canvas = pickCanvas(scene, id)
    try {
      const out = await relight(canvas, scene, id)
      image = { jpeg: out.bytes, w: out.w, h: out.h }
      source = { kind: "archive", key: canvas.key }
    } catch (err) {
      console.error(JSON.stringify({ evt: "relight_failed", id, err: String(err) }))
      failed = true
    }
  }

  yield { type: "stage", stage: "varnishing" }

  // Layer 7: may the question be printed on the placard?
  const display: DisplayVerdict = flagged ? "unsafe" : displayVerdict(text, det, aiMod?.display)
  const question = display === "unsafe" ? null : text

  if (failed || !image || !source) {
    // The PRD's failure path: a real Monet from the archive, its real title, and an invitation to try again.
    const fallback = canvas ?? pickCanvas(scene, `${id}:fallback`)
    log({ id, text, det, aiMod, scene, display, source: { kind: "fallback", key: fallback.key }, check, saved: false, ms: Date.now() - started })
    yield {
      type: "done",
      painting: {
        id: null,
        src: `/archive/${fallback.key}.jpg`,
        w: fallback.w,
        h: fallback.h,
        title: fallback.title,
        year: fallback.date,
        alt: `${fallback.title}, ${fallback.date}, an oil painting by Claude Monet.`,
        question,
        line: DRYING,
        credit: creditFor(fallback, false),
        shareable: false,
        notice: DRYING,
      },
    }
    return
  }

  // A relit archive canvas has none of the AI's motif in it, so its title can't name one.
  const placard = placardFor(source.kind === "ai" ? scene : { ...scene, motif: "none" }, id)
  const record: PaintingRecord = {
    v: 1,
    id,
    createdAt: new Date().toISOString(),
    question,
    display,
    scene,
    title: placard.title,
    year: placard.year,
    line,
    source,
    w: image.w,
    h: image.h,
    salon: question !== null && salonEligible(text, display, Boolean(aiMod)),
    reports: [],
  }

  let saved = false
  let notice: string | null = null
  if (hasStorage() && canSave()) {
    try {
      await savePainting(record, image.jpeg)
      saved = true
      noteSave()
      if (record.salon) await addToSalon(record).catch((err) => console.error(JSON.stringify({ evt: "salon_failed", id, err: String(err) })))
    } catch (err) {
      console.error(JSON.stringify({ evt: "save_failed", id, err: String(err) }))
    }
  }
  if (!saved) notice = hasStorage() ? "The studio is full today, so this one can't be shared." : "Saving is off on this server, so this one can't be shared."

  log({ id, text, det, aiMod, scene, display, source, check, saved, ms: Date.now() - started })
  const archive = source.kind === "archive" ? archiveByKey(source.key) : null
  yield {
    type: "done",
    painting: {
      id: saved ? id : null,
      src: saved ? `/img/${id}` : `data:image/jpeg;base64,${image.jpeg.toString("base64")}`,
      w: image.w,
      h: image.h,
      title: record.title,
      year: String(record.year),
      alt: describeScene(scene),
      question,
      line,
      credit: archive ? creditFor(archive, true) : null,
      shareable: saved,
      notice,
    },
  }
}

/**
 * The PRD's tuning record. Function logs are the store: private to the team,
 * and kept for an hour on Hobby (a day on Pro), which is the short retention
 * the PRD asks for without spending a single Blob write.
 */
function log(entry: Record<string, unknown>) {
  console.info(JSON.stringify({ evt: "painting", ...entry }))
}
