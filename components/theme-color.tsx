"use client"

import { useEffect } from "react"

/** Sets the browser chrome colour while mounted, and puts the previous one back after. */
export function ThemeColor({ color }: { color: string }) {
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (!meta) return
    const previous = meta.content
    meta.content = color
    return () => {
      meta.content = previous
    }
  }, [color])
  return null
}
