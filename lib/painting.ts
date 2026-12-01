import "server-only"

import { archiveByKey } from "./archive"
import { creditFor, type Painting } from "./pipeline"
import { describeScene } from "./scene"
import type { PaintingRecord } from "./store"

/** A stored record as the page shows it. */
export function toPainting(record: PaintingRecord): Painting {
  const archive = record.source.kind === "ai" ? null : archiveByKey(record.source.key)
  return {
    id: record.id,
    src: `/img/${record.id}`,
    w: record.w,
    h: record.h,
    title: record.title,
    year: String(record.year),
    alt: describeScene(record.scene),
    question: record.question,
    line: record.line,
    credit: archive ? creditFor(archive, record.source.kind === "archive") : null,
    shareable: !record.withdrawn,
    notice: null,
  }
}
