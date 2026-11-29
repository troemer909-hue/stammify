import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost";
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: ButtonVariant }

const variants: Record<ButtonVariant, string> = {
  primary: "bg-coral text-white hover:bg-coral/90 focus-visible:ring-coral",
  secondary: "border border-teal/20 bg-white text-teal hover:bg-cream focus-visible:ring-teal",
  ghost: "text-teal hover:bg-teal/5 focus-visible:ring-teal",
};

export function Button({ variant = "primary", className, ...props }: ButtonProps) {
  return <button className={cn("inline-flex min-h-10 items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50", variants[variant], className)} {...props} />;
}
