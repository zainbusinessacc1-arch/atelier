"use client";

import clsx from "clsx";
import { forwardRef } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const base =
  "inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-all focus:outline-none focus:ring-2 focus:ring-accent-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary:
    "bg-accent text-white hover:bg-accent/90 shadow-[0_1px_0_rgba(255,255,255,0.05)_inset]",
  secondary:
    "bg-bg-raised text-fg border border-border hover:bg-bg-hover",
  ghost:
    "bg-transparent text-fg-muted hover:text-fg hover:bg-bg-hover",
  danger:
    "bg-transparent text-red-400 hover:bg-red-500/10",
};

const sizes: Record<Size, string> = {
  sm: "h-7 px-2.5 text-[12px]",
  md: "h-8 px-3 text-[13px]",
  lg: "h-10 px-4 text-[14px]",
};

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = "secondary", size = "md", className, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      className={clsx(base, variants[variant], sizes[size], className)}
      {...rest}
    />
  );
});
