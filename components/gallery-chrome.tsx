import Link from "next/link"

import { EaselIcon } from "@/components/easel-icon"
import { ThemeColor } from "@/components/theme-color"
import { SITE_NAME } from "@/lib/constants"
import { HEX } from "@/lib/design"

const NAV = [
  { href: "/salon", label: "The Salon" },
  { href: "/about", label: "About" },
] as const

const navLink =
  "inline-flex min-h-11 items-center text-[15px] text-muted-foreground no-underline transition-colors duration-150 hover:text-foreground aria-[current=page]:text-foreground aria-[current=page]:underline aria-[current=page]:decoration-primary aria-[current=page]:underline-offset-8"

export function GalleryHeader({ current }: { current?: "/salon" | "/about" }) {
  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-6 px-4 py-2 sm:px-8">
      <ThemeColor color={HEX.wall} />
      <Link href="/" className="inline-flex min-h-11 items-center gap-2.5 font-museum text-lg text-foreground no-underline">
        <EaselIcon className="size-5 text-primary" />
        {SITE_NAME}
      </Link>
      <nav aria-label="Site">
        <ul className="flex gap-6">
          {NAV.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className={navLink} aria-current={current === item.href ? "page" : undefined}>
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}

export function GalleryFooter() {
  return (
    <footer className="mx-auto w-full max-w-6xl px-4 pt-16 pb-10 sm:px-8">
      <p className="border-t pt-6 text-[13px] leading-5 text-muted-foreground">
        Not affiliated with Anthropic. Claude here is Claude Monet, the painter.
      </p>
    </footer>
  )
}
