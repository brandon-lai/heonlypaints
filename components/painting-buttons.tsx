"use client"

import { Download, Share } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { downloadPainting } from "@/lib/download"
import type { Painting } from "@/lib/pipeline"
import { sharePainting } from "@/lib/share"

type Variant = "default" | "secondary" | "ghost"

export function ShareButton({ painting, variant = "default" }: { painting: Painting; variant?: Variant }) {
  if (!painting.id) return null
  const id = painting.id
  return (
    <Button variant={variant} onClick={() => sharePainting(id, painting.title)}>
      <Share />
      Share
    </Button>
  )
}

export function DownloadButton({
  painting,
  variant = "secondary",
  size,
  className,
}: {
  painting: Painting
  variant?: Variant
  size?: "default" | "sm"
  className?: string
}) {
  const [busy, setBusy] = useState(false)
  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      aria-busy={busy || undefined}
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        try {
          await downloadPainting(painting)
        } catch {
          toast("Unable to prepare the download. Try again.")
        } finally {
          setBusy(false)
        }
      }}
    >
      <Download />
      Download
    </Button>
  )
}
