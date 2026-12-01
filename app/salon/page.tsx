import type { Metadata, Viewport } from "next"
import Image from "next/image"
import Link from "next/link"

import { GalleryFooter, GalleryHeader } from "@/components/gallery-chrome"
import { buttonVariants } from "@/components/ui/button"
import { readSalon } from "@/lib/store"
import { HEX } from "@/lib/design"


export const viewport: Viewport = { themeColor: HEX.wall }
export const revalidate = 60

export const metadata: Metadata = {
  title: "The Salon",
  description: "Questions people asked Claude, and what Claude Monet painted instead.",
}

export default async function SalonPage() {
  const entries = await readSalon()

  return (
    <div data-theme="gallery" className="flex min-h-dvh flex-col">
      <GalleryHeader current="/salon" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-10 sm:px-8 sm:pt-16">
        <h1 className="font-museum text-5xl leading-[1.05] tracking-[-0.02em] sm:text-[56px]">The Salon</h1>
        <p className="mt-4 max-w-xl text-lg leading-7 text-muted-foreground">
          Questions people asked, and what Monet painted instead.
        </p>

        {entries.length === 0 ? (
          <div className="mt-16 flex max-w-md flex-col items-start gap-4">
            <h2 className="font-museum text-3xl leading-tight">The walls are bare.</h2>
            <p className="leading-6 text-muted-foreground">
              Paintings appear here when someone asks a question Monet is happy to hang.
            </p>
            <Link href="/" className={buttonVariants({ className: "mt-2 no-underline" })}>
              Ask Claude something
            </Link>
          </div>
        ) : (
          <ul className="mt-12 gap-x-10 sm:columns-2 lg:columns-3">
            {entries.map((entry) => (
              <li key={entry.id} className="mb-14 break-inside-avoid">
                <Link href={`/p/${entry.id}`} className="group block text-foreground no-underline">
                  <Image
                    src={`/img/${entry.id}`}
                    alt=""
                    width={entry.w}
                    height={entry.h}
                    sizes="(min-width: 1024px) 340px, (min-width: 640px) 45vw, 100vw"
                    className="h-auto w-full rounded-canvas bg-canvas-ground shadow-hang transition-[translate] duration-200 ease-out motion-safe:group-hover:-translate-y-0.5"
                  />
                  <p className="mt-5 font-museum text-lg leading-snug [overflow-wrap:anywhere]">“{entry.question}”</p>
                  <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
                    <cite className="font-museum text-[15px] italic">{entry.title}</cite>, {entry.year}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
      <GalleryFooter />
    </div>
  )
}
