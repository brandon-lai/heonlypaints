import "server-only"

import { hashDevice, hashIp } from "./limits"

const DEVICE_COOKIE = "hop_d"
const DEVICE_RE = /^[0-9a-f-]{36}$/

/**
 * Hashes the caller's IP and device id; neither is stored raw anywhere.
 * Returns a Set-Cookie value when this is the device's first visit.
 */
export function identify(req: Request) {
  const cookie = req.headers.get("cookie") ?? ""
  const found = cookie.match(/(?:^|;\s*)hop_d=([^;]+)/)?.[1]
  const device = found && DEVICE_RE.test(found) ? found : crypto.randomUUID()
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local"
  const setCookie =
    device === found
      ? null
      : `${DEVICE_COOKIE}=${device}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${process.env.NODE_ENV === "production" ? "; Secure" : ""}`
  return { ipHash: hashIp(ip), deviceHash: hashDevice(device), setCookie }
}

/** BotID only answers on Vercel; locally and in tests every caller is a person. */
export async function isBot() {
  if (!process.env.VERCEL) return false
  const { checkBotId } = await import("botid/server")
  const verdict = await checkBotId()
  return verdict.isBot
}
