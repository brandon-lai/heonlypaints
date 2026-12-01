import { ImageResponse } from "next/og"

import { HEX } from "@/lib/design"
import { FRAME, fitPainting, GiltFrame, OG_SIZE, ogFonts, wallBackground } from "@/lib/og"
import { ID_RE, loadPainting } from "@/lib/store"

export const alt = "A painting by Claude Monet beside the question that inspired it"
export const size = OG_SIZE
export const contentType = "image/png"
export const revalidate = 86400
export function generateStaticParams() {
  return []
}

const MAX_W = 600
const MAX_H = 630 - 2 * 56 - 2 * (FRAME + 3)

function questionSize(q: string) {
  if (q.length <= 40) return 40
  if (q.length <= 90) return 34
  if (q.length <= 170) return 28
  return 23
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const found = ID_RE.test(id) ? await loadPainting(id, true) : null
  const fonts = await ogFonts()

  if (!found || found.record.withdrawn) {
    return new ImageResponse(
      (
        <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: wallBackground, color: HEX.wallText, fontFamily: "Bodoni", fontSize: 56 }}>
          This canvas is blank.
        </div>
      ),
      { ...size, fonts },
    )
  }

  const { record, jpeg } = found
  const art = await fitPainting(jpeg, record.w, record.h, MAX_W, MAX_H)
  const q = record.question

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: wallBackground, padding: 56, gap: 56, alignItems: "center" }}>
        <div style={{ display: "flex", width: MAX_W + 2 * (FRAME + 3), justifyContent: "center", flexShrink: 0 }}>
          <GiltFrame {...art} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: "Inter", fontSize: 22, color: HEX.wallMuted }}>
            {q ? "Someone asked Claude" : "Someone asked Claude a question"}
          </div>
          {q && (
            <div
              style={{
                display: "flex",
                marginTop: 18,
                padding: "16px 24px",
                borderRadius: 24,
                background: HEX.bubble,
                color: HEX.ink,
                fontFamily: "Inter",
                fontSize: questionSize(q),
                lineHeight: 1.3,
                maxHeight: 330,
                overflow: "hidden",
              }}
            >
              {q}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", marginTop: 40, fontFamily: "Bodoni", color: HEX.wallText }}>
            <div style={{ fontSize: 30, fontStyle: "italic", lineHeight: 1.2 }}>
              {record.title}, {String(record.year)}
            </div>
            <div style={{ marginTop: 10, fontSize: 22, fontWeight: 700, color: HEX.wallMuted }}>Claude Monet painted this instead.</div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  )
}
