import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type AvatarRole = "self" | "grandparent" | "parent";
interface AvatarProps extends HTMLAttributes<HTMLSpanElement> { initials: string; role?: AvatarRole }
const roleStyles: Record<AvatarRole, string> = {
  self: "ring-coral", grandparent: "ring-amber-400", parent: "ring-green-500",
};

export function Avatar({ initials, role = "parent", className, ...props }: AvatarProps) {
  return <span aria-label={props["aria-label"] ?? initials} className={cn("inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-cream text-sm font-semibold text-teal ring-2 ring-offset-2 ring-offset-white", roleStyles[role], className)} {...props}>{initials}</span>;
}
