import { revalidatePath } from "next/cache"

import { checkReport } from "@/lib/limits"
import { identify, isBot } from "@/lib/request"
import { ID_RE, reportPainting } from "@/lib/store"

export async function POST(req: Request) {
  if (await isBot()) return Response.json({ error: "forbidden" }, { status: 403 })
  let id: unknown
  try {
    id = ((await req.json()) as { id?: unknown })?.id
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 })
  }
  if (typeof id !== "string" || !ID_RE.test(id)) return Response.json({ error: "not_found" }, { status: 404 })

  const { deviceHash } = identify(req)
  if (!checkReport(deviceHash)) return Response.json({ error: "too_many" }, { status: 429 })

  const result = await reportPainting(id, deviceHash)
  if (!result.ok) return Response.json({ error: "not_found" }, { status: 404 })
  if (result.changed) {
    revalidatePath(`/p/${id}`)
    revalidatePath(`/p/${id}/opengraph-image`)
    revalidatePath("/salon")
  }
  return Response.json({ ok: true })
}
