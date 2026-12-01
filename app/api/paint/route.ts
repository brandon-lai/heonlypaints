import { paint, type PaintEvent } from "@/lib/pipeline"
import { identify, isBot } from "@/lib/request"

// The PRD's budget is about 30 seconds; the slack covers a slow image model.
export const maxDuration = 60

export async function POST(req: Request) {
  if (await isBot()) return Response.json({ error: "forbidden" }, { status: 403 })

  let question: unknown
  try {
    question = ((await req.json()) as { question?: unknown })?.question
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 })
  }

  const { ipHash, deviceHash, setCookie } = identify(req)
  const encoder = new TextEncoder()
  const line = (ev: PaintEvent) => encoder.encode(`${JSON.stringify(ev)}\n`)

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const ev of paint(question, { ipHash, deviceHash })) {
          if (req.signal.aborted) break
          controller.enqueue(line(ev))
        }
      } catch (err) {
        console.error("paint failed", err)
        controller.enqueue(line({ type: "error", reason: "server" }))
      }
      controller.close()
    },
  })

  const headers = new Headers({
    "content-type": "application/x-ndjson; charset=utf-8",
    "cache-control": "no-store",
    "x-accel-buffering": "no",
  })
  if (setCookie) headers.append("set-cookie", setCookie)
  return new Response(stream, { headers })
}
