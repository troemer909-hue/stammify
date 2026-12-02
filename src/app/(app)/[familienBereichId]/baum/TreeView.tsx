"use client";

import { useCallback, useMemo, useState, type MouseEvent } from "react";
import Link from "next/link";
import {
  ReactFlow,
  Controls,
  Background,
  BackgroundVariant,
  type Node,
  type Edge,
  type NodeTypes,
} from "@xyflow/react";
import dagre from "@dagrejs/dagre";
import { Archive, GitFork, X } from "lucide-react";
import { cn, formatDatum, vollname } from "@/lib/utils";
import { ancestorDistances, type TreePerson } from "./treeLayout";
import { PersonNode, type PersonNodeData } from "./PersonNode";
import "@xyflow/react/dist/style.css";

const NODE_W = 176;
const NODE_H = 72;

const nodeTypes: NodeTypes = { person: PersonNode };

type TreeRole = "self" | "parent" | "grandparent" | "other";

function roleFor(distances: Map<string, number>, id: string): TreeRole {
  const d = distances.get(id);
  if (d === 0) return "self";
  if (d === 1) return "parent";
  if (d === 2) return "grandparent";
  return "other";
}

function buildLayout(
  people: TreePerson[],
  distances: Map<string, number>,
  onSelect: (p: TreePerson) => void,
): { nodes: Node[]; edges: Edge[] } {
  const visibleIds = new Set(people.map((p) => p.id));

  const nodes: Node[] = people.map((person) => ({
    id: person.id,
    type: "person",
    position: { x: 0, y: 0 },
    data: { person, role: roleFor(distances, person.id), onSelect } satisfies PersonNodeData,
  }));

  const edges: Edge[] = [];
  const partnerSeen = new Set<string>();

  for (const person of people) {
    for (const parentId of person.parentIds) {
      if (visibleIds.has(parentId)) {
        edges.push({
          id: `${parentId}->${person.id}`,
          source: parentId,
          target: person.id,
          type: "smoothstep",
          style: { stroke: "#2D7D6F", strokeWidth: 2 },
        });
      }
    }
    for (const partnerId of person.partnerIds) {
      if (!visibleIds.has(partnerId)) continue;
      const key = [person.id, partnerId].sort().join(":");
      if (partnerSeen.has(key)) continue;
      partnerSeen.add(key);
      edges.push({
        id: `partner:${key}`,
        source: person.id,
        target: partnerId,
        type: "straight",
        style: { stroke: "#D4A017", strokeWidth: 2, strokeDasharray: "6 4" },
      });
    }
  }

  // Apply dagre layout (only parent-child edges drive positioning)
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: "TB", ranksep: 90, nodesep: 48, marginx: 48, marginy: 48 });
  for (const node of nodes) g.setNode(node.id, { width: NODE_W, height: NODE_H });
  for (const edge of edges) {
    if (!edge.id.startsWith("partner:")) g.setEdge(edge.source, edge.target);
  }
  dagre.layout(g);

  const positionedNodes = nodes.map((node) => {
    const pos = g.node(node.id);
    return { ...node, position: { x: pos.x - NODE_W / 2, y: pos.y - NODE_H / 2 } };
  });

  return { nodes: positionedNodes, edges };
}

export function TreeView({ familienBereichId, personen }: { familienBereichId: string; personen: TreePerson[] }) {
  const newestId = [...personen].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]?.id ?? "";
  const [focusId, setFocusId] = useState(newestId);
  const [generationFilter, setGenerationFilter] = useState<"three" | "all" | "ancestors">("three");
  const [view, setView] = useState<"tree" | "list">("tree");
  const [selected, setSelected] = useState<TreePerson | null>(null);

  const distances = useMemo(() => ancestorDistances(personen, focusId), [personen, focusId]);

  const visiblePeople = useMemo(
    () =>
      personen.filter((p) => {
        if (generationFilter === "all") return true;
        const d = distances.get(p.id);
        if (generationFilter === "ancestors") return d !== undefined;
        return d !== undefined && d <= 2;
      }),
    [personen, distances, generationFilter],
  );

  const handleSelect = useCallback((p: TreePerson) => setSelected(p), []);
  const handleNodeClick = useCallback((_: MouseEvent, node: Node) => {
    const d = node.data as PersonNodeData;
    setSelected(d.person);
  }, []);

  const { nodes, edges } = useMemo(
    () => buildLayout(visiblePeople, distances, handleSelect),
    [visiblePeople, distances, handleSelect],
  );

  const graphKey = `${focusId}-${generationFilter}-${visiblePeople.length}`;

  if (personen.length === 0) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-10 text-center">
        <GitFork className="mx-auto text-teal" size={32} aria-hidden="true" />
        <p className="mt-3 font-medium text-stone-900">Hier gibt es noch keinen Stammbaum.</p>
        <Link href={`/${familienBereichId}/baum/neu`} className="mt-4 inline-flex rounded-lg bg-coral px-4 py-2 text-sm font-medium text-white">
          Erste Person hinzufügen
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-stone-200 bg-white p-4">
        <label className="grid gap-1 text-xs font-medium text-stone-500">
          Fokusperson
          <select value={focusId} onChange={(e) => setFocusId(e.target.value)} className="h-10 min-w-48 rounded-lg border border-stone-200 px-3 text-sm text-stone-900">
            {personen.map((p) => <option key={p.id} value={p.id}>{vollname(p.vorname, p.nachname)}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-medium text-stone-500">
          Generationen
          <select value={generationFilter} onChange={(e) => setGenerationFilter(e.target.value as typeof generationFilter)} className="h-10 min-w-40 rounded-lg border border-stone-200 px-3 text-sm text-stone-900">
            <option value="three">3 Generationen</option>
            <option value="all">Alle</option>
            <option value="ancestors">Vorfahren</option>
          </select>
        </label>
        <div className="ml-auto flex gap-1 rounded-lg bg-stone-100 p-1" aria-label="Ansicht">
          <button type="button" aria-pressed={view === "tree"} onClick={() => setView("tree")} className={cn("flex h-9 items-center gap-2 rounded-md px-3 text-sm", view === "tree" ? "bg-white text-teal shadow-sm" : "text-stone-500")}><GitFork size={16} aria-hidden="true" />Baum</button>
          <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")} className={cn("flex h-9 items-center gap-2 rounded-md px-3 text-sm", view === "list" ? "bg-white text-teal shadow-sm" : "text-stone-500")}><Archive size={16} aria-hidden="true" />Liste</button>
        </div>
      </div>

      {view === "list" ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visiblePeople.map((person) => (
            <button type="button" key={person.id} onClick={() => setSelected(person)} className="rounded-xl border border-stone-200 bg-white p-4 text-left transition hover:border-teal/40 hover:shadow-sm">
              <span className="font-medium text-stone-900">{vollname(person.vorname, person.nachname)}</span>
              <span className="mt-1 block text-sm text-stone-500">{person.geburtsdatum ? `* ${formatDatum(person.geburtsdatum)}` : "Geburtsdatum nicht hinterlegt"}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="h-[70vh] overflow-hidden rounded-xl border border-stone-200 bg-white">
          <ReactFlow
            key={graphKey}
            defaultNodes={nodes}
            defaultEdges={edges}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.15 }}
            minZoom={0.15}
            maxZoom={2}
            nodesDraggable={false}
            nodesConnectable={false}
            elementsSelectable={false}
            onNodeClick={handleNodeClick}
            panOnScroll
            zoomOnPinch
            proOptions={{ hideAttribution: true }}
          >
            <Controls showInteractive={false} />
            <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#e7e5e4" />
          </ReactFlow>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 grid items-end bg-black/40 sm:items-center sm:justify-center sm:p-6" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelected(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="person-title" className="w-full rounded-t-2xl bg-white p-6 shadow-xl sm:max-w-md sm:rounded-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-stone-500">{roleFor(distances, selected.id) === "self" ? "Fokusperson" : roleFor(distances, selected.id) === "parent" ? "Elternteil" : roleFor(distances, selected.id) === "grandparent" ? "Großelternteil" : "Familienmitglied"}</p>
                <h2 id="person-title" className="mt-1 text-xl font-semibold text-stone-900">{vollname(selected.vorname, selected.nachname)}</h2>
              </div>
              <button type="button" aria-label="Details schließen" onClick={() => setSelected(null)} className="rounded-full p-2 text-stone-500 hover:bg-stone-100"><X size={18} /></button>
            </div>
            <dl className="mt-5 space-y-2 text-sm">
              {selected.geburtsdatum && <div className="flex justify-between gap-4"><dt className="text-stone-500">Geboren</dt><dd className="text-right text-stone-900">{formatDatum(selected.geburtsdatum)}</dd></div>}
              {selected.sterbedatum && <div className="flex justify-between gap-4"><dt className="text-stone-500">Verstorben</dt><dd className="text-right text-stone-900">{formatDatum(selected.sterbedatum)}</dd></div>}
              {selected.geburtsort && <div className="flex justify-between gap-4"><dt className="text-stone-500">Geburtsort</dt><dd className="text-right text-stone-900">{selected.geburtsort}</dd></div>}
              <div className="flex justify-between gap-4"><dt className="text-stone-500">Geschichten</dt><dd className="text-right text-stone-900">{selected.geschichtenCount}</dd></div>
            </dl>
            <Link href={`/${familienBereichId}/personen/${selected.id}`} className="mt-6 flex min-h-11 items-center justify-center rounded-lg border border-teal px-4 text-sm font-medium text-teal hover:bg-teal/5">Vollständiges Personenprofil</Link>
            <button type="button" onClick={() => setSelected(null)} className="mt-3 w-full rounded-lg bg-teal px-4 py-2.5 text-sm font-medium text-white">Schließen</button>
          </section>
        </div>
      )}
    </div>
  );
}
