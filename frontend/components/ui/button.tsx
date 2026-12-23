import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";

import { joinClassNames } from "@/lib/class-names";

const buttonStyles = cva(
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
  {
    variants: {
      variant: {
        primary: "bg-accent text-accent-foreground hover:opacity-90",
        secondary: "border border-border bg-card text-foreground hover:bg-soft-surface",
        ghost: "text-foreground hover:bg-soft-surface",
        danger: "border border-accent text-accent hover:bg-soft-surface",
        success: "border border-success/50 bg-success-surface text-success hover:border-success",
        warning: "border border-warning/50 bg-warning-surface text-warning hover:border-warning",
        info: "border border-info/50 bg-info-surface text-info hover:border-info",
      },
      size: {
        regular: "min-h-11 px-5 text-[15px]",
        small: "min-h-9 px-3.5 text-sm",
      },
    },
    defaultVariants: { variant: "primary", size: "regular" },
  },
);

interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonStyles> {
  /** Renders the child element (for example a link) with the button styles. */
  renderAsChild?: boolean;
}

export function Button({
  variant,
  size,
  renderAsChild = false,
  className,
  type = "button",
  ...buttonProps
}: ButtonProps) {
  const Component = renderAsChild ? Slot : "button";
  return (
    <Component
      className={joinClassNames(buttonStyles({ variant, size }), className)}
      {...(renderAsChild ? {} : { type })}
      {...buttonProps}
    />
  );
}
