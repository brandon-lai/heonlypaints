"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"

// The colors come from the theme tokens, which follow data-theme, so no next-themes.
const Toaster = (props: ToasterProps) => (
  <Sonner
    theme="light"
    position="bottom-center"
    className="toaster group"
    style={
      {
        "--normal-bg": "var(--popover)",
        "--normal-text": "var(--popover-foreground)",
        "--normal-border": "var(--border)",
        "--border-radius": "var(--radius)",
        "--font-family": "var(--font-system)",
      } as React.CSSProperties
    }
    toastOptions={{ classNames: { toast: "!shadow-float !text-[15px]" } }}
    {...props}
  />
)

export { Toaster }
