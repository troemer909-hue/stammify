"use client";

import { TREE_NODE_RADIUS, type TreePerson, type TreePosition } from "./treeLayout";

export type TreeRole = "self" | "parent" | "grandparent" | "other";

const roleColors: Record<TreeRole, string> = {
  self: "var(--brand-coral)",
  parent: "var(--brand-green)",
  grandparent: "var(--brand-amber)",
  other: "#78716c",
};

export function TreeNode({
  person,
  position,
  role,
  onSelect,
}: {
  person: TreePerson;
  position: TreePosition;
  role: TreeRole;
  onSelect: (person: TreePerson) => void;
}) {
  const initials = `${person.vorname[0] ?? ""}${person.nachname?.[0] ?? ""}`.toUpperCase();
  const name = [person.vorname, person.nachname].filter(Boolean).join(" ");
  const clipId = `person-avatar-${person.id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const select = () => onSelect(person);

  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`${name}, ${role === "self" ? "Fokusperson" : role === "parent" ? "Elternteil" : role === "grandparent" ? "Großelternteil" : "Person"}`}
      onClick={select}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          select();
        }
      }}
      className="cursor-pointer outline-none"
      transform={`translate(${position.x}, ${position.y})`}
    >
      <title>{name}</title>
      <circle r={TREE_NODE_RADIUS} fill="white" stroke={roleColors[role]} strokeWidth="5" />
      {person.fotoUrl ? (
        <>
          <defs><clipPath id={clipId}><circle r={TREE_NODE_RADIUS - 5} /></clipPath></defs>
          <image href={person.fotoUrl} x={-TREE_NODE_RADIUS + 5} y={-TREE_NODE_RADIUS + 5} width={(TREE_NODE_RADIUS - 5) * 2} height={(TREE_NODE_RADIUS - 5) * 2} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clipId})`} />
        </>
      ) : (
        <text textAnchor="middle" dominantBaseline="central" className="fill-stone-700 text-base font-semibold">{initials}</text>
      )}
      <text y={TREE_NODE_RADIUS + 21} textAnchor="middle" className="fill-stone-900 text-[13px] font-medium">{name.length > 18 ? `${name.slice(0, 17)}…` : name}</text>
      {!person.lebt && <text y={TREE_NODE_RADIUS + 38} textAnchor="middle" className="fill-stone-500 text-[11px]">†</text>}
    </g>
  );
}
