import type { Metadata, Viewport } from "next"
import Link from "next/link"
import type { ReactNode } from "react"

import { GalleryFooter, GalleryHeader } from "@/components/gallery-chrome"
import { buttonVariants } from "@/components/ui/button"
import { ARCHIVE } from "@/lib/archive"
import { SITE_NAME } from "@/lib/constants"
import { HEX } from "@/lib/design"


export const viewport: Viewport = { themeColor: HEX.wall }
export const metadata: Metadata = {
  title: "About",
  description: `What ${SITE_NAME} is, where its paintings come from and what it keeps.`,
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-14">
      <h2 className="font-museum text-3xl leading-tight">{title}</h2>
      <div className="mt-4 flex flex-col gap-4 text-[17px] leading-7 text-muted-foreground [&_strong]:font-semibold [&_strong]:text-foreground">
        {children}
      </div>
    </section>
  )
}

export default function AboutPage() {
  return (
    <div data-theme="gallery" className="flex min-h-dvh flex-col">
      <GalleryHeader current="/about" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-10 sm:px-8 sm:pt-16">
        <div className="max-w-[38rem]">
          <h1 className="font-museum text-5xl leading-[1.05] tracking-[-0.02em] sm:text-[56px]">About</h1>
          <p className="mt-6 text-xl leading-8">
            You ask Claude anything. Claude Monet, who has no interest in your question, paints you something instead.
          </p>

          <Section title="Why he won’t answer">
            <p>
              He is busy. Your question still decides what he paints: it is read for a subject, a time of day, the weather, a
              season and a mood, and it goes on the label underneath as the inspiration.
            </p>
          </Section>

          <Section title="Where the paintings come from">
            <p>
              When an image model is connected, Monet paints a new canvas for every question. When it isn’t, he takes one of
              21 of his real canvases from the studio archive and relights it for your question, changing its light, weather
              and palette. The label says which one it was.
            </p>
            <p>
              Questions are read by an AI model through Vercel’s AI Gateway, and every question and painting passes safety
              checks before anyone sees it. A question that fails them still gets a painting, but its label reads “a question
              Monsieur Monet did not care for”.
            </p>
          </Section>

          <Section title="What is kept">
            <ul className="flex list-disc flex-col gap-2 ps-5 marker:text-primary">
              <li>
                <strong>Shared paintings.</strong> Each one keeps its question and has a permanent link. Only some are hung in
                the Salon.
              </li>
              <li>
                <strong>Request logs, for one hour.</strong> The question, how it was read and whether it was filtered, used to
                tune the painter.
              </li>
              <li>
                <strong>A device cookie and a hashed IP address.</strong> They limit how many paintings one person can ask
                for. The hash changes every day and the raw address is never stored.
              </li>
            </ul>
            <p>There are no accounts, no ads and no analytics.</p>
          </Section>

          <Section title="Reporting a painting">
            <p>
              Every shared painting has a Report button. One report takes it out of the Salon. Two take its question off the
              label. Three take the painting down.
            </p>
          </Section>

          <Section title="The canvases">
            <p>
              The archive is 21 of Monet’s paintings from museum open-access collections, in the public domain or released under
              CC0, by way of Wikimedia Commons.
            </p>
            <ul className="flex flex-col gap-2">
              {ARCHIVE.map((canvas) => (
                <li key={canvas.key} className="text-[15px] leading-6">
                  <a href={canvas.source} className="font-museum text-base italic">
                    {canvas.title}
                  </a>
                  , {canvas.date}. {canvas.collection}. {canvas.license}.
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Not affiliated with Anthropic">
            <p>
              {SITE_NAME} is a parody. It is not made by or connected to Anthropic, whose assistant is also called Claude. Claude
              here is Claude Monet, the painter, born in Paris in 1840. Set in Bodoni Moda, under the SIL Open Font License.
            </p>
          </Section>

          <Link href="/" className={buttonVariants({ className: "mt-14 no-underline" })}>
            Ask Claude something
          </Link>
        </div>
      </main>
      <GalleryFooter />
    </div>
  )
}
