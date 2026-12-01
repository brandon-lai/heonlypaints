import { ID_RE, loadPainting } from "@/lib/store"

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const id = (await ctx.params).id.replace(/\.jpe?g$/, "")
  const found = ID_RE.test(id) ? await loadPainting(id) : null
  if (!found || found.record.withdrawn) {
    return new Response("Not found", { status: 404, headers: { "cache-control": "public, max-age=60" } })
  }
  // A day at the edge, not a year: a painting taken down after reports has to
  // disappear without a purge API. Each miss costs one Blob read.
  return new Response(new Uint8Array(found.jpeg), {
    headers: {
      "content-type": "image/jpeg",
      "cache-control": "public, max-age=86400, s-maxage=86400",
      "content-disposition": `inline; filename="he-only-paints-${id}.jpg"`,
    },
  })
}
