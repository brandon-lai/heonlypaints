import { SITE_NAME, UNCARED_FOR } from "./constants"
import { HEX } from "./design"

type Input = { src: string; title: string; year: string; question: string | null; id: string | null }

type Row = { text: string; font: string; color: string; size: number; leading: number; gap: number }

const MARGIN = 120
const PAD_X = 40
const PAD_Y = 36

function wrap(ctx: CanvasRenderingContext2D, text: string, font: string, width: number) {
  ctx.font = font
  const lines: string[] = []
  let line = ""
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width <= width || !line) line = next
    else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  // A single word wider than the label is broken by character.
  return lines.flatMap((l) => {
    if (ctx.measureText(l).width <= width) return [l]
    const out: string[] = []
    let part = ""
    for (const ch of l) {
      if (ctx.measureText(part + ch).width > width && part) {
        out.push(part)
        part = ch
      } else part += ch
    }
    return part ? [...out, part] : out
  })
}

/** The painting on the gallery wall with its placard, as a PNG. */
export async function downloadPainting(p: Input) {
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-bodoni").trim() || "Didot, serif"
  const sans = "system-ui, -apple-system, 'Segoe UI', sans-serif"
  await Promise.all(
    [`700 26px ${family}`, `italic 400 34px ${family}`, `400 24px ${family}`].map((f) => document.fonts.load(f).catch(() => null)),
  )
  const img = new Image()
  img.src = p.src
  await img.decode()

  const scale = Math.min(1400 / img.naturalWidth, 1100 / img.naturalHeight, 1.5)
  const pw = Math.round(img.naturalWidth * scale)
  const ph = Math.round(img.naturalHeight * scale)
  const W = Math.max(pw + MARGIN * 2, 1200)
  const labelW = Math.min(640, Math.max(pw, 520))
  const inner = labelW - PAD_X * 2

  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d")!
  const f = (style: string, size: number) => `${style} ${size}px ${family}`
  const rows: Row[] = [
    { text: "Claude Monet", font: f("700", 26), color: HEX.labelInk, size: 26, leading: 34, gap: 0 },
    { text: "French, born Paris 1840, died Giverny 1926", font: f("400", 20), color: HEX.labelMuted, size: 20, leading: 28, gap: 0 },
  ]
  const titleFont = f("italic 400", 32)
  const yearText = `, ${p.year}`
  const titleLines = wrap(ctx, p.title, titleFont, inner)
  const rowsAfter: Row[] = [
    { text: "Oil on canvas", font: f("400", 22), color: HEX.labelInk, size: 22, leading: 32, gap: 0 },
    ...wrap(ctx, `Inspired by: ${p.question ? `“${p.question}”` : UNCARED_FOR}`, f("400", 22), inner).map((text, i) => ({
      text,
      font: f("400", 22),
      color: HEX.labelInk,
      size: 22,
      leading: 32,
      gap: i === 0 ? 18 : 0,
    })),
  ]
  ctx.font = titleFont
  const lastTitleW = ctx.measureText(titleLines[titleLines.length - 1]).width
  ctx.font = f("400", 32)
  const yearOnOwnLine = lastTitleW + ctx.measureText(yearText).width > inner
  const titleRows = titleLines.length + (yearOnOwnLine ? 1 : 0)
  const labelH = PAD_Y * 2 + rows.reduce((n, r) => n + r.leading + r.gap, 0) + 18 + titleRows * 42 + rowsAfter.reduce((n, r) => n + r.leading + r.gap, 0)
  const H = MARGIN + ph + 64 + labelH + MARGIN

  canvas.width = W
  canvas.height = H
  ctx.fillStyle = HEX.wall
  ctx.fillRect(0, 0, W, H)
  const light = ctx.createRadialGradient(W / 2, MARGIN, 0, W / 2, MARGIN, Math.max(W, H) * 0.75)
  light.addColorStop(0, HEX.wallLit)
  light.addColorStop(1, HEX.wall)
  ctx.fillStyle = light
  ctx.fillRect(0, 0, W, H)

  const px = Math.round((W - pw) / 2)
  ctx.save()
  ctx.shadowColor = "rgba(8, 12, 20, 0.6)"
  ctx.shadowBlur = 60
  ctx.shadowOffsetY = 30
  ctx.fillStyle = HEX.wall
  ctx.fillRect(px, MARGIN, pw, ph)
  ctx.restore()
  ctx.drawImage(img, px, MARGIN, pw, ph)

  const lx = px
  const ly = MARGIN + ph + 64
  ctx.save()
  ctx.shadowColor = "rgba(8, 12, 20, 0.45)"
  ctx.shadowBlur = 8
  ctx.shadowOffsetY = 2
  ctx.fillStyle = HEX.label
  ctx.beginPath()
  ctx.roundRect(lx, ly, labelW, labelH, 3)
  ctx.fill()
  ctx.restore()

  let y = ly + PAD_Y
  const draw = (r: Row) => {
    y += r.gap
    ctx.font = r.font
    ctx.fillStyle = r.color
    ctx.fillText(r.text, lx + PAD_X, y + r.size)
    y += r.leading
  }
  ctx.textBaseline = "alphabetic"
  rows.forEach(draw)
  y += 18
  titleLines.forEach((line, i) => {
    ctx.font = titleFont
    ctx.fillStyle = HEX.labelInk
    ctx.fillText(line, lx + PAD_X, y + 32)
    if (i === titleLines.length - 1 && !yearOnOwnLine) {
      const w = ctx.measureText(line).width
      ctx.font = f("400", 32)
      ctx.fillText(yearText, lx + PAD_X + w, y + 32)
    }
    y += 42
  })
  if (yearOnOwnLine) {
    ctx.font = f("400", 32)
    ctx.fillText(p.year, lx + PAD_X, y + 32)
    y += 42
  }
  rowsAfter.forEach(draw)

  ctx.font = `400 20px ${sans}`
  ctx.fillStyle = HEX.wallMuted
  ctx.textAlign = "right"
  ctx.fillText(p.id ? `${location.host}/p/${p.id}` : SITE_NAME, px + pw, H - MARGIN / 2)

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"))
  if (!blob) throw new Error("toBlob failed")
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `${p.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "painting"}-claude-monet.png`
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
