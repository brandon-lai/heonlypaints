import { readFile } from "node:fs/promises"
import { join } from "node:path"

import { ImageResponse } from "next/og"

import { archiveByKey } from "@/lib/archive"
import { SITE_NAME } from "@/lib/constants"
import { HEX } from "@/lib/design"
import { fitPainting, GiltFrame, OG_SIZE, ogFonts, wallBackground } from "@/lib/og"

export const alt = "A chat asking Claude the meaning of life, answered with a Monet painting of water lilies"
export const size = OG_SIZE
export const contentType = "image/png"

const EASEL = (
  <svg aria-hidden="true" viewBox="0 0 24 24" width="30" height="30" fill="none" stroke={HEX.ink} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2.5v2" />
    <rect x="5.5" y="4.5" width="13" height="9" rx="1" />
    <path d="M4 15h16" />
    <path d="M8.5 15 6.5 21.5" />
    <path d="m15.5 15 2 6.5" />
    <path d="M12 15v4" />
  </svg>
)

export default async function Image() {
  const canvas = archiveByKey("water-lilies")!
  const [jpeg, fonts] = await Promise.all([readFile(join(process.cwd(), "public/archive", `${canvas.key}.jpg`)), ogFonts()])
  const art = await fitPainting(jpeg, canvas.w, canvas.h, 420, 420)

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 560, padding: "48px 56px", background: HEX.paper, color: HEX.ink, fontFamily: "Inter" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 28, fontWeight: 600 }}>
            {EASEL}
            Claude
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: 28 }}>
            <div style={{ display: "flex", alignSelf: "flex-end", padding: "16px 24px", borderRadius: 26, background: HEX.bubble, fontSize: 30 }}>
              What’s the meaning of life?
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 30 }}>
              {EASEL}
              Non. I paint.
            </div>
          </div>
          <div style={{ fontFamily: "Bodoni", fontSize: 26, color: HEX.inkMuted }}>{SITE_NAME}</div>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", background: wallBackground.replace("32% 45%", "50% 45%") }}>
          <GiltFrame {...art} />
        </div>
      </div>
    ),
    { ...size, fonts },
  )
}
