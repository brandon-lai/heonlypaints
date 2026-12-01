import type { Metadata, Viewport } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"

import { EmptyWall } from "@/components/empty-wall"
import { GalleryFooter, GalleryHeader } from "@/components/gallery-chrome"
import { DownloadButton, ShareButton } from "@/components/painting-buttons"
import { Placard } from "@/components/placard"
import { ReportButton } from "@/components/report-button"
import { buttonVariants } from "@/components/ui/button"
import { SITE_NAME } from "@/lib/constants"
import { toPainting } from "@/lib/painting"
import { ID_RE, loadPainting } from "@/lib/store"
import { HEX } from "@/lib/design"

// Built on first visit, then served from cache. A report revalidates the page at once.

export const viewport: Viewport = { themeColor: HEX.wall }
export const revalidate = 86400
export function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ id: string }> }

async function load(id: string) {
  if (!ID_RE.test(id)) return null
  return loadPainting(id, true)
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await load((await params).id)
  if (!found) return { title: "Not found" }
  if (found.record.withdrawn) return { title: "This painting has come down", robots: { index: false } }
  const { title, question } = found.record
  return {
    title: { absolute: `${title} · Claude Monet` },
    description: question
      ? `Someone asked Claude: “${question}” Claude painted this instead.`
      : "Someone asked Claude a question. Claude painted this instead.",
    openGraph: { siteName: SITE_NAME, type: "article" },
  }
}

export default async function PaintingPage({ params }: Props) {
  const found = await load((await params).id)
  if (!found) notFound()

  if (found.record.withdrawn) {
    return (
      <div data-theme="gallery" className="flex min-h-dvh flex-col">
        <GalleryHeader />
        <EmptyWall
          title="This painting has come down."
          body="Several visitors reported it, so it is no longer on the wall."
        >
          {/* The paler patch a painting leaves on a wall. */}
          <div aria-hidden="true" className="aspect-[4/3] w-48 rounded-canvas bg-wall-lit sm:w-64" />
        </EmptyWall>
        <GalleryFooter />
      </div>
    )
  }

  const painting = toPainting(found.record)
  const aspect = painting.w / painting.h

  return (
    <div data-theme="gallery" className="flex min-h-dvh flex-col">
      <GalleryHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 pt-6 sm:px-8 sm:pt-10 lg:flex-row lg:items-end lg:gap-14">
        <div className="relative isolate flex min-w-0 flex-1 justify-center">
          <div
            aria-hidden="true"
            className="absolute -inset-x-4 -inset-y-10 -z-10 bg-[radial-gradient(ellipse_closest-side,var(--wall-lit),transparent)] sm:-inset-x-16"
          />
          <div className="w-full" style={{ maxWidth: `min(100%, calc(min(72dvh, 46rem) * ${aspect}))` }}>
            <Image
              src={painting.src}
              alt={painting.alt}
              width={painting.w}
              height={painting.h}
              sizes="(min-width: 1024px) 720px, 100vw"
              preload
              className="h-auto w-full rounded-canvas bg-canvas-ground shadow-hang"
            />
          </div>
        </div>
        <div className="flex w-full shrink-0 flex-col items-start gap-6 lg:w-[22rem]">
          <Placard painting={painting} titleAs="h1" />
          <div className="flex flex-wrap gap-3">
            <Link href="/" className={buttonVariants({ className: "no-underline" })}>
              Ask Claude something
            </Link>
            <ShareButton painting={painting} variant="secondary" />
          </div>
          {/* Quieter actions share one row; the negative margin lines their icons up with the placard. */}
          <div className="-mt-2 -ms-3 flex flex-wrap items-center gap-1">
            <DownloadButton painting={painting} variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground" />
            <ReportButton id={found.record.id} />
          </div>
        </div>
      </main>
      <GalleryFooter />
    </div>
  )
}
