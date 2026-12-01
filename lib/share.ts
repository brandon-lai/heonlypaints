import { toast } from "sonner"

/** Phones get the share sheet; everywhere else the link goes on the clipboard. */
export async function sharePainting(id: string, title: string) {
  const url = `${location.origin}/p/${id}`
  if (navigator.share && matchMedia("(pointer: coarse)").matches) {
    try {
      await navigator.share({ title: `${title}, by Claude Monet`, url })
      return
    } catch (err) {
      if ((err as DOMException)?.name === "AbortError") return
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    toast("Link copied")
  } catch {
    toast("Copy this link to share it", { description: url, duration: 10_000 })
  }
}
