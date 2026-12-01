import type { SVGProps } from "react"

/** Lucide has no easel, so this one is drawn on Lucide's 24 grid at a 1.5 stroke. */
export function EaselIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M12 2.5v2" />
      <rect x="5.5" y="4.5" width="13" height="9" rx="1" />
      <path d="M4 15h16" />
      <path d="M8.5 15 6.5 21.5" />
      <path d="m15.5 15 2 6.5" />
      <path d="M12 15v4" />
    </svg>
  )
}
