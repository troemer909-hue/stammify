"use client";

import Image from "next/image";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { CalendarDays } from "lucide-react";
import { vollname } from "@/lib/utils";
import { TREE_NODE_HEIGHT, TREE_NODE_WIDTH, type TreePerson } from "./treeLayout";

export type TreeRole = "self" | "parent" | "grandparent" | "other";
export interface PersonNodeData extends Record<string, unknown> {
  person: TreePerson;
  role: TreeRole;
  onSelect: (person: TreePerson) => void;
}
export type PersonFlowNode = Node<PersonNodeData, "person">;

const roleColors: Record<TreeRole, string> = {
  self: "var(--brand-coral)",
  parent: "var(--brand-green)",
  grandparent: "var(--brand-amber)",
  other: "#78716c",
};

function year(value: string | null) {
  return value?.match(/\b\d{4}\b/)?.[0] ?? null;
}

export function PersonNode({ data, selected }: NodeProps<PersonFlowNode>) {
  const { person, role } = data;
  const fullName = vollname(person.vorname, person.nachname);
  const birthYear = year(person.geburtsdatum);
  const deathYear = year(person.sterbedatum);
  const years = [birthYear, deathYear ?? (!person.lebt ? "†" : null)].filter(Boolean).join(" – ");

  return <div
    role="button"
    tabIndex={0}
    aria-label={`${fullName}${years ? `, ${years}` : ""}; Profil öffnen`}
    onKeyDown={(event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        data.onSelect(person);
      }
    }}
    className="relative flex cursor-grab items-center gap-3 rounded-xl border bg-white p-3 text-left shadow-sm transition-shadow active:cursor-grabbing"
    style={{ width: TREE_NODE_WIDTH, height: TREE_NODE_HEIGHT, borderColor: selected ? roleColors[role] : "#e7e5e4", boxShadow: selected ? `0 0 0 2px ${roleColors[role]}33` : undefined }}
  >
    <Handle id="top" type="target" position={Position.Top} className="!size-2 !border-0 !bg-teal" />
    <Handle id="bottom" type="source" position={Position.Bottom} className="!size-2 !border-0 !bg-teal" />
    <Handle id="left" type="target" position={Position.Left} className="!size-2 !border-0 !bg-amber-400" />
    <Handle id="right" type="source" position={Position.Right} className="!size-2 !border-0 !bg-amber-400" />
    <div className="relative size-14 shrink-0 overflow-hidden rounded-full bg-stone-100" style={{ outline: `3px solid ${roleColors[role]}` }}>
      {person.fotoUrl ? <Image src={person.fotoUrl} alt="" fill sizes="56px" unoptimized className="object-cover" /> : <span aria-hidden="true" className="grid h-full place-items-center text-sm font-semibold text-stone-600">{`${person.vorname[0] ?? ""}${person.nachname?.[0] ?? ""}`.toUpperCase()}</span>}
    </div>
    <div className="min-w-0 flex-1">
      <p className="line-clamp-2 text-sm font-semibold leading-5 text-stone-900">{fullName}</p>
      {years ? <p className="mt-1 flex items-center gap-1 text-xs text-stone-500"><CalendarDays size={12} aria-hidden="true" />{years}</p> : <p className="mt-1 text-xs text-stone-400">Keine Jahresangaben</p>}
      {person.geburtsort && <p className="mt-1 truncate text-xs text-stone-500">{person.geburtsort}</p>}
    </div>
  </div>;
}
