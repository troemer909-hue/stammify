"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { TreePerson } from "./treeLayout";

export type PersonNodeData = {
  person: TreePerson;
  role: "self" | "parent" | "grandparent" | "other";
  onSelect: (person: TreePerson) => void;
};

const roleBorder: Record<string, string> = {
  self: "#E8614A",
  parent: "#2D7D6F",
  grandparent: "#D4A017",
  other: "#a8a29e",
};

function yearFrom(dateStr: string | null): string | null {
  if (!dateStr) return null;
  const m = dateStr.match(/\b(\d{4})\b/);
  return m ? m[1] : null;
}

export function PersonNode({ data }: NodeProps) {
  const { person, role, onSelect } = data as PersonNodeData;
  const initials = `${person.vorname[0] ?? ""}${person.nachname?.[0] ?? ""}`.toUpperCase();
  const name = [person.vorname, person.nachname].filter(Boolean).join(" ");
  const birthYear = yearFrom(person.geburtsdatum);
  const deathYear = yearFrom(person.sterbedatum);
  const lifespan = [birthYear ? `* ${birthYear}` : "", deathYear ? `† ${deathYear}` : !person.lebt ? "†" : ""].filter(Boolean).join("  ");

  return (
    <>
      <Handle type="target" position={Position.Top} style={{ opacity: 0, pointerEvents: "none" }} />
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect(person)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(person); } }}
        style={{ borderColor: roleBorder[role] }}
        className="flex w-44 cursor-pointer items-center gap-3 rounded-xl border-2 bg-white px-3 py-2.5 shadow-sm transition-shadow hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-teal"
      >
        <div
          style={{ borderColor: roleBorder[role] }}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 bg-stone-100 text-sm font-semibold text-stone-700 overflow-hidden"
        >
          {person.fotoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={person.fotoUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            initials
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold leading-tight text-stone-900">{name}</p>
          {lifespan && <p className="mt-0.5 text-xs text-stone-500">{lifespan}</p>}
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} style={{ opacity: 0, pointerEvents: "none" }} />
    </>
  );
}
