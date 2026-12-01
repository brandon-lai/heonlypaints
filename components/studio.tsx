"use client"

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"

import { Placard } from "@/components/placard"
import { ThemeColor } from "@/components/theme-color"
import { DownloadButton, ShareButton } from "@/components/painting-buttons"
import { Button } from "@/components/ui/button"
import { DRYING } from "@/lib/constants"
import { HEX } from "@/lib/design"
import type { Painting } from "@/lib/pipeline"
import { REDUCED_VARNISH_MS, Reveal, VARNISH_MS, type RevealPhase, type Spec } from "@/lib/reveal"
import { cn } from "@/lib/utils"

const LABEL: Record<RevealPhase, string> = {
  underpainting: "Underpainting",
  blocking: "Blocking in color",
  broken: "Broken color",
  varnishing: "Varnishing",
  done: "",
}

/** The canvas sits on an easel: a clamp and mast above it, a ledge and splayed legs below. */
function Easel({ aspect, children }: { aspect: number; children: ReactNode }) {
  const width: CSSProperties = { width: `min(100%, calc(var(--canvas-h) * ${aspect}))` }
  return (
    <div className="flex w-full flex-col items-center">
      <div className="relative" style={{ ...width, aspectRatio: aspect }}>
        <div aria-hidden className="absolute -top-10 left-1/2 h-12 w-3 -translate-x-1/2 rounded-t-[2px] bg-easel" />
        <div aria-hidden className="absolute -top-2.5 left-1/2 z-20 h-4 w-14 -translate-x-1/2 rounded-[2px] bg-easel" />
        {children}
      </div>
      <div aria-hidden className="relative h-14 sm:h-16" style={width}>
        <div className="absolute -inset-x-[4%] top-0 h-3 rounded-[2px] bg-easel shadow-label" />
        <div className="absolute top-3 left-[20%] h-full w-2.5 origin-top rotate-[9deg] bg-easel [mask-image:linear-gradient(black,transparent)]" />
        <div className="absolute top-3 left-1/2 h-full w-2.5 -translate-x-1/2 bg-easel [mask-image:linear-gradient(black,transparent)]" />
        <div className="absolute top-3 right-[20%] h-full w-2.5 origin-top -rotate-[9deg] bg-easel [mask-image:linear-gradient(black,transparent)]" />
      </div>
    </div>
  )
}

function RevealCanvas({
  seed,
  spec,
  painting,
  reduced,
  onPhase,
  onImageError,
}: {
  seed: string
  spec: Spec | null
  painting: Painting | null
  reduced: boolean
  onPhase: (phase: RevealPhase) => void
  onImageError: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engine = useRef<Reveal | null>(null)
  const [phase, setPhase] = useState<RevealPhase>("underpainting")
  const onPhaseRef = useRef(onPhase)
  const onErrorRef = useRef(onImageError)
  useEffect(() => {
    onPhaseRef.current = onPhase
    onErrorRef.current = onImageError
  })

  useEffect(() => {
    const canvas = canvasRef.current!
    const reveal = new Reveal(canvas, {
      seed,
      reduced,
      onPhase: (p) => {
        setPhase(p)
        onPhaseRef.current(p)
      },
    })
    engine.current = reveal
    reveal.start()
    const ro = new ResizeObserver(() => reveal.resize())
    ro.observe(canvas)
    return () => {
      ro.disconnect()
      reveal.destroy()
      engine.current = null
    }
    // The engine lives for one painting; the studio remounts this per question.
  }, [seed, reduced])

  useEffect(() => {
    if (spec) engine.current?.setSpec(spec)
  }, [spec])

  useEffect(() => {
    if (!painting) return
    let live = true
    const img = new Image()
    img.decoding = "async"
    img.src = painting.src
    img
      .decode()
      .then(() => live && engine.current?.setImage(img))
      .catch(() => live && onErrorRef.current())
    return () => {
      live = false
    }
  }, [painting])

  const varnished = phase === "varnishing" || phase === "done"
  return (
    <div className="relative z-10 size-full overflow-hidden rounded-canvas bg-canvas-ground shadow-hang">
      <canvas
        ref={canvasRef}
        className="block size-full"
        role="img"
        aria-label="A canvas, being painted"
        aria-hidden={varnished || undefined}
      />
      {painting && (
        // eslint-disable-next-line @next/next/no-img-element -- a data URL or a freshly made image; nothing to optimise
        <img
          src={painting.src}
          alt={painting.alt}
          width={painting.w}
          height={painting.h}
          className={cn("image-outline absolute inset-0 size-full object-cover transition-opacity ease-out", varnished ? "opacity-100" : "opacity-0")}
          style={{ transitionDuration: `${reduced ? REDUCED_VARNISH_MS : VARNISH_MS}ms` }}
          aria-hidden={!varnished || undefined}
        />
      )}
    </div>
  )
}

export type StudioState = { key: number; spec: Spec | null; painting: Painting | null; failed: boolean }

export function Studio({ studio, reduced, onAskAgain }: { studio: StudioState; reduced: boolean; onAskAgain: () => void }) {
  const sectionRef = useRef<HTMLElement>(null)
  const placardRef = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<RevealPhase>("underpainting")
  const [imageFailed, setImageFailed] = useState(false)
  const { painting } = studio
  const failed = studio.failed || imageFailed
  const revealed = phase === "done" && !failed && painting !== null

  // A live region that arrives already holding text is often not announced, so
  // it mounts empty and takes the first stage a beat later.
  const [live, setLive] = useState(false)
  useEffect(() => {
    sectionRef.current?.focus({ preventScroll: true })
    const t = setTimeout(() => setLive(true), 150)
    return () => clearTimeout(t)
  }, [])


  useEffect(() => {
    if (!revealed) return
    const el = placardRef.current
    el?.focus({ preventScroll: true })
    el?.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" })
  }, [revealed, reduced])

  const aspect = painting ? painting.w / painting.h : 4 / 3
  const status = failed ? DRYING : LABEL[phase]

  return (
    <main
      ref={sectionRef}
      tabIndex={-1}
      aria-labelledby="studio-title"
      className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col items-center px-4 pt-[max(4rem,9dvh)] pb-16 outline-none [--canvas-h:min(56dvh,40rem)] animate-in duration-500 fade-in sm:px-8"
    >
      <ThemeColor color={HEX.wall} />
      <h1 id="studio-title" className="sr-only">
        Monet’s studio
      </h1>
      <Easel aspect={aspect}>
        <RevealCanvas
          key={studio.key}
          seed={String(studio.key)}
          spec={studio.spec}
          painting={painting}
          reduced={reduced}
          onPhase={setPhase}
          onImageError={() => setImageFailed(true)}
        />
      </Easel>

      <div className="mt-6 flex w-full flex-col items-center gap-6">
        <p role="status" className={cn("min-h-6 text-center font-museum text-base text-muted-foreground", !failed && "italic", revealed && "sr-only")}>
          {live ? status : ""}
        </p>

        {revealed && painting && (
          <div className="flex w-full flex-col items-center gap-6 animate-in duration-300 fade-in motion-safe:slide-in-from-bottom-2">
            <Placard ref={placardRef} painting={painting} tabIndex={-1} aria-label="Placard" role="group" className="outline-none" />
            {painting.notice && <p className="max-w-[22rem] text-center text-[15px] leading-6 text-muted-foreground">{painting.notice}</p>}
            <div className="flex flex-wrap justify-center gap-3">
              <ShareButton painting={painting} />
              <Button variant={painting.id ? "secondary" : "default"} onClick={onAskAgain}>
                Ask again
              </Button>
              <DownloadButton painting={painting} variant="ghost" />
            </div>
          </div>
        )}

        {failed && (
          <Button onClick={onAskAgain} className="animate-in fade-in">
            Ask again
          </Button>
        )}
      </div>
    </main>
  )
}
