import "server-only"

import { createHash } from "node:crypto"

/**
 * Rate limits and caps, held in memory on each function instance.
 *
 * This is deliberately approximate. A shared counter would cost a Blob write
 * per request, and on Hobby that allowance is worth more as share links. With
 * Fluid compute one instance serves many requests, so per-instance windows
 * stop the casual hammering the PRD worries about, and BotID stops the
 * scripted kind. The hard ceiling on money is the AI Gateway balance itself:
 * with auto top-up off, the gateway refuses once the credit is spent.
 */

const HOUR = 3_600_000
export const PER_HOUR = Number(process.env.PAINTINGS_PER_HOUR || 10)
export const DAILY_SPEND_CAP_USD = Number(process.env.DAILY_SPEND_CAP_USD || 5)
// 40 saves a day, about 60 uploads with Salon rewrites, keeps a Hobby month under 2,000.
export const DAILY_SAVE_CAP = Number(process.env.DAILY_SAVE_CAP || 40)

type State = { day: string; spend: number; saves: number; hits: Map<string, number[]> }
const g = globalThis as unknown as { __hopLimits?: State }

function today() {
  return new Date().toISOString().slice(0, 10)
}

function state(): State {
  const day = today()
  if (!g.__hopLimits || g.__hopLimits.day !== day) g.__hopLimits = { day, spend: 0, saves: 0, hits: new Map() }
  return g.__hopLimits
}

/** IPs are never stored: only a salted hash whose salt changes every day. */
export function hashIp(ip: string) {
  const secret = process.env.IP_HASH_SECRET || "dev-only-salt"
  return createHash("sha256").update(`${today()}:${secret}:${ip}`).digest("base64url").slice(0, 16)
}

export function hashDevice(device: string) {
  const secret = process.env.IP_HASH_SECRET || "dev-only-salt"
  return createHash("sha256").update(`device:${secret}:${device}`).digest("base64url").slice(0, 16)
}

function recent(key: string, now: number) {
  const s = state()
  const list = (s.hits.get(key) ?? []).filter((t) => now - t < HOUR)
  s.hits.set(key, list)
  return list
}

export type Gate = { ok: true } | { ok: false; reason: "limited"; retryInMinutes: number } | { ok: false; reason: "napping" }

export function checkLimits(ipHash: string, deviceHash: string, expectedCost: number): Gate {
  const now = Date.now()
  const s = state()
  for (const key of [`ip:${ipHash}`, `dev:${deviceHash}`]) {
    const list = recent(key, now)
    if (list.length >= PER_HOUR) return { ok: false, reason: "limited", retryInMinutes: Math.max(1, Math.ceil((HOUR - (now - list[0])) / 60_000)) }
  }
  if (expectedCost > 0 && s.spend + expectedCost > DAILY_SPEND_CAP_USD) return { ok: false, reason: "napping" }
  return { ok: true }
}

export function noteAttempt(ipHash: string, deviceHash: string) {
  const now = Date.now()
  for (const key of [`ip:${ipHash}`, `dev:${deviceHash}`]) recent(key, now).push(now)
  const s = state()
  if (s.hits.size > 5000) for (const [k, v] of s.hits) if (!v.length || now - v[v.length - 1] > HOUR) s.hits.delete(k)
}

export function noteSpend(usd: number) {
  state().spend += usd
}

export function spendToday() {
  return state().spend
}

/** Whether today's save allowance has room; the caller increments on success. */
export function canSave() {
  return state().saves < DAILY_SAVE_CAP
}
export function noteSave() {
  state().saves += 1
}

/** Reports are cheap to send and expensive to store, so they get their own window. */
export function checkReport(deviceHash: string) {
  const now = Date.now()
  const list = recent(`rep:${deviceHash}`, now)
  if (list.length >= 5) return false
  list.push(now)
  return true
}
