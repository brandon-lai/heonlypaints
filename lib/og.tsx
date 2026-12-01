import "server-only"

import { readFile } from "node:fs/promises"
import { join } from "node:path"

import sharp from "sharp"

import { HEX } from "./design"

export const OG_SIZE = { width: 1200, height: 630 }

const font = (file: string) => readFile(join(process.cwd(), "assets/fonts", file))

export async function ogFonts() {
  const [bodoni, bodoniItalic, bodoniBold, inter, interSemi] = await Promise.all([
    font("BodoniModa-Regular.ttf"),
    font("BodoniModa-Italic.ttf"),
    font("BodoniModa-Bold.ttf"),
    font("Inter-Regular.ttf"),
    font("Inter-SemiBold.ttf"),
  ])
  return [
    { name: "Bodoni", data: bodoni, weight: 400 as const, style: "normal" as const },
    { name: "Bodoni", data: bodoniItalic, weight: 400 as const, style: "italic" as const },
    { name: "Bodoni", data: bodoniBold, weight: 700 as const, style: "normal" as const },
    { name: "Inter", data: inter, weight: 400 as const, style: "normal" as const },
    { name: "Inter", data: interSemi, weight: 600 as const, style: "normal" as const },
  ]
}

/** Fits a painting inside a box and returns it as a JPEG data URL at 1.5× for the share card. */
export async function fitPainting(jpeg: Buffer, w: number, h: number, maxW: number, maxH: number) {
  const scale = Math.min(maxW / w, maxH / h)
  const width = Math.round(w * scale)
  const height = Math.round(h * scale)
  const out = await sharp(jpeg)
    .resize(Math.round(width * 1.5), Math.round(height * 1.5), { fit: "fill" })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer()
  return { src: `data:image/jpeg;base64,${out.toString("base64")}`, width, height }
}

export const FRAME = 18

/** The share card's gilt frame. The page itself hangs the canvas unframed. */
export function GiltFrame({ src, width, height }: { src: string; width: number; height: number }) {
  return (
    <div
      style={{
        display: "flex",
        padding: FRAME,
        background: `linear-gradient(135deg, ${HEX.gilt200}, ${HEX.gilt500} 30%, ${HEX.gilt300} 55%, ${HEX.gilt700})`,
        boxShadow: "0 30px 50px -20px rgba(4, 8, 14, 0.8), 0 8px 16px -6px rgba(4, 8, 14, 0.55)",
      }}
    >
      <div style={{ display: "flex", padding: 3, background: HEX.gilt800 }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- next/og renders a plain img */}
        <img src={src} width={width} height={height} alt="" style={{ display: "block" }} />
      </div>
    </div>
  )
}

export const wallBackground = `radial-gradient(ellipse 60% 70% at 32% 45%, ${HEX.wallLit}, ${HEX.wall})`
