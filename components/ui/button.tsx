// Owned copy of shadcn's base-nova button. Changed from upstream: named transition
// properties (incl. scale) instead of transition-all, a 0.96 press under motion-safe
// instead of translate-y, solid hover steps instead of /80 fills, 44px default height,
// and the global :focus-visible outline instead of a translucent ring.
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-transparent bg-clip-padding font-semibold whitespace-nowrap select-none transition-[background-color,color,box-shadow,scale] duration-150 ease-out motion-safe:not-disabled:not-data-disabled:not-aria-[haspopup]:active:scale-[0.96] disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary-hover",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary-hover",
        outline: "border-input bg-transparent text-foreground hover:bg-accent",
        ghost: "text-foreground hover:bg-accent hover:text-accent-foreground",
        destructive: "bg-secondary text-foreground hover:bg-secondary-hover",
        link: "h-auto px-0 text-link underline underline-offset-4 hover:decoration-2",
      },
      size: {
        default: "h-11 px-5 text-[15px] has-[>svg:first-child]:ps-[18px]",
        sm: "relative h-9 px-3.5 text-sm after:absolute after:-inset-y-[5px] after:inset-x-0 has-[>svg:first-child]:ps-3",
        lg: "h-12 px-6 text-base has-[>svg:first-child]:ps-[22px]",
        icon: "size-11",
        // 36px to sit inside the composer; the pseudo-element extends the hit area to 44px.
        "icon-sm": "relative size-9 after:absolute after:-inset-[5px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return <ButtonPrimitive data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />
}

export { Button, buttonVariants }
