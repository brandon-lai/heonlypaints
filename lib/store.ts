import "server-only"

import { randomBytes } from "node:crypto"
import { mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"

import { del as blobDel, get as blobGet, put as blobPut } from "@vercel/blob"

import type { DisplayVerdict } from "./moderate"
import type { Scene } from "./scene"

/**
 * Storage, sized for Vercel Blob on Hobby, where uploads and lists ("advanced
 * operations") are capped at 2,000 a month and going over locks the store for
 * thirty days, taking every share link with it. So:
 *
 * - one painting is one blob: a small JSON record followed by the JPEG;
 * - the Salon is a single index file, rewritten only for Salon-eligible
 *   paintings, and nothing on a request path ever lists;
 * - deletes are free, so a reported painting leaves the Salon by rewriting
 *   the index without it;
 * - a daily save cap (lib/limits) keeps the month inside the allowance.
 *
 * Local development, and any machine without a Blob token, writes the same
 * layout under .data/. On Vercel without a token there is no storage at all and
 * paintings are shown but not saved.
 */

export type Source = { kind: "ai"; model: string } | { kind: "archive"; key: string } | { kind: "fallback"; key: string }

export type PaintingRecord = {
  v: 1
  id: string
  createdAt: string
  /** The question as shown on the placard; null when the display filter refused it. */
  question: string | null
  display: DisplayVerdict
  scene: Scene
  title: string
  year: number
  line: string
  source: Source
  w: number
  h: number
  salon: boolean
  /** Hashed device ids of people who reported it. Two hide the question; three take the painting down. */
  reports: string[]
  withdrawn?: boolean
}

export type SalonEntry = Pick<PaintingRecord, "id" | "question" | "title" | "year" | "w" | "h" | "createdAt">

type Driver = {
  name: "blob" | "fs"
  put(pathname: string, body: Buffer, contentType: string): Promise<void>
  get(pathname: string, fresh?: boolean): Promise<Buffer | null>
  del(pathname: string): Promise<void>
}

const blobDriver: Driver = {
  name: "blob",
  async put(pathname, body, contentType) {
    await blobPut(pathname, body, { access: "private", contentType, addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60 })
  },
  async get(pathname, fresh) {
    const r = await blobGet(pathname, { access: "private", useCache: !fresh })
    if (!r || r.statusCode !== 200) return null
    return Buffer.from(await new Response(r.stream).arrayBuffer())
  },
  async del(pathname) {
    await blobDel(pathname)
  },
}

const root = () => path.join(process.cwd(), ".data")
const safe = (p: string) => {
  if (!/^[a-z0-9/_.-]+$/.test(p) || p.includes("..")) throw new Error("bad path")
  return path.join(root(), p)
}
const fsDriver: Driver = {
  name: "fs",
  async put(pathname, body) {
    const file = safe(pathname)
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, body)
  },
  async get(pathname) {
    try {
      return await readFile(safe(pathname))
    } catch {
      return null
    }
  },
  async del(pathname) {
    await rm(safe(pathname), { force: true })
  },
}

export function driver(): Driver | null {
  if (process.env.STORAGE === "none") return null
  if (process.env.BLOB_READ_WRITE_TOKEN) return blobDriver
  if (process.env.VERCEL) return null
  return fsDriver
}

export function hasStorage() {
  return driver() !== null
}

const ID_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"
export function newId() {
  const bytes = randomBytes(10)
  let id = ""
  for (const b of bytes) id += ID_ALPHABET[b % ID_ALPHABET.length]
  return id
}
export const ID_RE = /^[a-z2-9]{10}$/

// Blob layout: "HOP1" | uint32 record length | record JSON | JPEG bytes.
const MAGIC = Buffer.from("HOP1")
export function pack(record: PaintingRecord, jpeg: Buffer) {
  const json = Buffer.from(JSON.stringify(record))
  const len = Buffer.alloc(4)
  len.writeUInt32BE(json.length)
  return Buffer.concat([MAGIC, len, json, jpeg])
}
export function unpack(buf: Buffer): { record: PaintingRecord; jpeg: Buffer } | null {
  if (buf.length < 8 || !buf.subarray(0, 4).equals(MAGIC)) return null
  const n = buf.readUInt32BE(4)
  try {
    return { record: JSON.parse(buf.subarray(8, 8 + n).toString("utf8")), jpeg: buf.subarray(8 + n) }
  } catch {
    return null
  }
}

const paintingPath = (id: string) => `paintings/${id}.hop`
const SALON_INDEX = "salon/index.json"
const SALON_MAX = 120

export async function savePainting(record: PaintingRecord, jpeg: Buffer) {
  const d = driver()
  if (!d) throw new Error("no storage")
  await d.put(paintingPath(record.id), pack(record, jpeg), "application/octet-stream")
}

// Paintings never change except when reported, so a small per-instance cache
// saves a read for the page, its OG image and the /img route in quick succession.
// Entries expire with the Blob cache (60s), so a report made on another instance shows up here soon after.
type Loaded = { record: PaintingRecord; jpeg: Buffer }
const memo = globalThis as unknown as { __hopPaintings?: Map<string, Loaded & { at: number }> }
const cache = (memo.__hopPaintings ??= new Map())
const MEMO_MS = 60_000

export async function loadPainting(id: string, fresh = false): Promise<Loaded | null> {
  if (!ID_RE.test(id)) return null
  const hit = cache.get(id)
  if (!fresh && hit && Date.now() - hit.at < MEMO_MS) return hit
  const d = driver()
  if (!d) return null
  const buf = await d.get(paintingPath(id), fresh)
  const out = buf ? unpack(buf) : null
  if (out) remember(id, out)
  return out
}

function remember(id: string, loaded: Loaded) {
  cache.delete(id)
  cache.set(id, { ...loaded, at: Date.now() })
  if (cache.size > 64) cache.delete(cache.keys().next().value!)
}

export async function readSalon(fresh = false): Promise<SalonEntry[]> {
  const d = driver()
  if (!d) return []
  const buf = await d.get(SALON_INDEX, fresh)
  if (!buf) return []
  try {
    const list = JSON.parse(buf.toString("utf8"))
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export async function addToSalon(record: PaintingRecord) {
  const d = driver()
  if (!d || !record.question) return
  const list = (await readSalon(true)).filter((e) => e.id !== record.id)
  const entry: SalonEntry = { id: record.id, question: record.question, title: record.title, year: record.year, w: record.w, h: record.h, createdAt: record.createdAt }
  await d.put(SALON_INDEX, Buffer.from(JSON.stringify([entry, ...list].slice(0, SALON_MAX))), "application/json")
}

export async function removeFromSalon(id: string) {
  const d = driver()
  if (!d) return false
  const list = await readSalon(true)
  if (!list.some((e) => e.id === id)) return false
  await d.put(SALON_INDEX, Buffer.from(JSON.stringify(list.filter((e) => e.id !== id))), "application/json")
  return true
}

/**
 * A report takes the painting out of the Salon at once. A second report from a
 * different device also replaces its question with the "did not care for"
 * placard on the share page. Returns whether anything changed.
 */
export async function reportPainting(id: string, reporter: string) {
  const d = driver()
  const found = await loadPainting(id, true)
  if (!d || !found) return { ok: false as const }
  const { record, jpeg } = found
  if (record.reports.includes(reporter)) return { ok: true as const, changed: false }
  record.reports = [...record.reports, reporter].slice(0, 8)
  if (record.salon) {
    record.salon = false
    await removeFromSalon(id)
  }
  if (record.reports.length >= 2) {
    record.question = null
    record.display = "unsafe"
  }
  if (record.reports.length >= 3) record.withdrawn = true
  await d.put(paintingPath(id), pack(record, jpeg), "application/octet-stream")
  remember(id, { record, jpeg })
  return { ok: true as const, changed: true }
}
