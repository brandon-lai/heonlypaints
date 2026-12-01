import type { HTMLAttributes, Ref } from "react"

import { UNCARED_FOR } from "@/lib/constants"
import type { Painting } from "@/lib/pipeline"
import { cn } from "@/lib/utils"

type Props = {
  painting: Pick<Painting, "title" | "year" | "question" | "credit">
  /** The title line is the page heading where the painting is the page. */
  titleAs?: "p" | "h1"
  ref?: Ref<HTMLDivElement>
} & HTMLAttributes<HTMLDivElement>

/** The museum tombstone label: artist, dates, title and year, medium, and the question as the inspiration. */
export function Placard({ painting, titleAs: Title = "p", ref, className, ...rest }: Props) {
  return (
    <div
      ref={ref}
      className={cn(
        "w-full max-w-[22rem] rounded-label bg-placard px-5 pt-4 pb-5 font-museum text-placard-foreground shadow-label",
        className,
      )}
      {...rest}
    >
      <p className="text-lg leading-snug font-bold">Claude Monet</p>
      <p className="text-[13px] leading-5 text-placard-muted">French, born Paris 1840, died Giverny 1926</p>
      <Title className="mt-3 text-xl leading-snug font-normal [overflow-wrap:anywhere]">
        <cite className="italic">{painting.title}</cite>, {painting.year}
      </Title>
      <p className="text-[15px] leading-6">Oil on canvas</p>
      <p className="mt-3 text-[15px] leading-6 [overflow-wrap:anywhere]">
        Inspired by: {painting.question ? `“${painting.question}”` : UNCARED_FOR}
      </p>
      {painting.credit && (
        <p className="mt-4 border-t border-placard-rule pt-3 text-[13px] leading-5 text-placard-muted">{painting.credit}</p>
      )}
    </div>
  )
}
