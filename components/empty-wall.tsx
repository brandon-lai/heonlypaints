import Link from "next/link"
import type { ReactNode } from "react"

import { buttonVariants } from "@/components/ui/button"

/** A wall with something missing from it: the 404, a withdrawn painting. */
export function EmptyWall({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-10 px-4 py-16 text-center sm:px-8">
      {children}
      <div className="flex max-w-md flex-col items-center gap-4">
        <h1 className="font-museum text-4xl leading-tight sm:text-5xl">{title}</h1>
        <p className="text-lg leading-7 text-muted-foreground">{body}</p>
        <Link href="/" className={buttonVariants({ className: "mt-2 no-underline" })}>
          Ask Claude something
        </Link>
      </div>
    </main>
  )
}
