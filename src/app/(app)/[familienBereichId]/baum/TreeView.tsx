"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  useEdgesState,
  useNodesState,
  type Edge,
} from "@xyflow/react";
import { Archive, GitFork, X } from "lucide-react";
import { cn, formatDatum, vollname } from "@/lib/utils";
import { ancestorDistances, layoutTree, type TreePerson } from "./treeLayout";
import { PersonNode, type PersonFlowNode, type TreeRole } from "./PersonNode";

const nodeTypes = { person: PersonNode };
const edgeDefaults = { selectable: false, deletable: false, focusable: false };

function FlowCanvas({
  familienBereichId,
  personen,
  roleFor,
  onSelect,
  layoutKey,
}: {
  familienBereichId: string;
  personen: TreePerson[];
  roleFor: (id: string) => TreeRole;
  onSelect: (person: TreePerson) => void;
  layoutKey: string;
}) {
  const layout = useMemo(() => layoutTree(personen), [personen]);
  const { fitView } = useReactFlow<PersonFlowNode, Edge>();
  const [nodes, setNodes, onNodesChange] = useNodesState<PersonFlowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const nextNodes = useMemo<PersonFlowNode[]>(() => personen.map((person) => {
    const position = layout.positions.get(person.id);
    return {
      id: person.id,
      type: "person",
      position: position ? { x: position.x, y: position.y } : { x: 0, y: 0 },
      focusable: false,
      data: { person, role: roleFor(person.id), onSelect },
    };
  }), [personen, layout, roleFor, onSelect]);

  const nextEdges = useMemo<Edge[]>(() => {
    const visibleIds = new Set(personen.map((person) => person.id));
    const parentEdges: Edge[] = [];
    for (const child of personen) {
      for (const parentId of child.parentIds) {
        if (!visibleIds.has(parentId)) continue;
        parentEdges.push({
          id: `parent:${parentId}:${child.id}`,
          source: parentId,
          target: child.id,
          sourceHandle: "bottom",
          targetHandle: "top",
          type: "smoothstep",
          style: { stroke: "var(--brand-teal)", strokeWidth: 2.5 },
          ...edgeDefaults,
        });
      }
    }

    const partnerPairs = new Map<string, [string, string]>();
    for (const person of personen) {
      for (const partnerId of person.partnerIds) {
        if (!visibleIds.has(partnerId) || person.id === partnerId) continue;
        const pair = [person.id, partnerId].sort((a, b) => a.localeCompare(b, "en")) as [string, string];
        partnerPairs.set(`${pair[0]}:${pair[1]}`, pair);
      }
    }
    const partnerEdges: Edge[] = [...partnerPairs.values()].map(([first, second]) => {
      const firstX = layout.positions.get(first)?.x ?? 0;
      const secondX = layout.positions.get(second)?.x ?? 0;
      const [source, target] = firstX <= secondX ? [first, second] : [second, first];
      return {
        id: `partner:${first}:${second}`,
        source,
        target,
        sourceHandle: "right",
        targetHandle: "left",
        type: "straight",
        style: { stroke: "var(--brand-amber)", strokeWidth: 2.5, strokeDasharray: "7 6" },
        ...edgeDefaults,
      };
    });
    return [...parentEdges, ...partnerEdges];
  }, [personen, layout]);

  useEffect(() => {
    setNodes(nextNodes);
    setEdges(nextEdges);
    const frame = requestAnimationFrame(() => { void fitView({ padding: 0.18, maxZoom: 1.15, duration: 250 }); });
    return () => cancelAnimationFrame(frame);
  }, [nextNodes, nextEdges, setNodes, setEdges, fitView, layoutKey]);

  return <ReactFlow<PersonFlowNode, Edge>
    data-tree-flow={familienBereichId}
    nodes={nodes}
    edges={edges}
    nodeTypes={nodeTypes}
    onNodesChange={onNodesChange}
    onEdgesChange={onEdgesChange}
    onNodeClick={(_, node) => onSelect(node.data.person)}
    nodesDraggable
    nodesConnectable={false}
    edgesReconnectable={false}
    deleteKeyCode={null}
    fitView
    fitViewOptions={{ padding: 0.18, maxZoom: 1.15 }}
    minZoom={0.25}
    maxZoom={1.8}
    panOnScroll
    selectionOnDrag={false}
    className="bg-[#fbfaf8]"
  >
    <Background color="#d6d3d1" gap={22} size={1} />
    <Controls position="top-left" showInteractive={false} />
    <MiniMap
      position="bottom-right"
      pannable
      zoomable
      nodeStrokeWidth={3}
      nodeColor={(node) => {
        const role = (node.data as PersonFlowNode["data"]).role;
        return role === "self" ? "var(--brand-coral)" : role === "parent" ? "var(--brand-green)" : role === "grandparent" ? "var(--brand-amber)" : "#78716c";
      }}
      className="!bg-white/90"
    />
  </ReactFlow>;
}

export function TreeView({ familienBereichId, personen }: { familienBereichId: string; personen: TreePerson[] }) {
  const newestPersonId = [...personen].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]?.id ?? "";
  const [focusId, setFocusId] = useState(newestPersonId);
  const [generationFilter, setGenerationFilter] = useState<"three" | "all" | "ancestors">("three");
  const [view, setView] = useState<"tree" | "list">("tree");
  const [selected, setSelected] = useState<TreePerson | null>(null);
  const ancestors = useMemo(() => ancestorDistances(personen, focusId), [personen, focusId]);

  const visiblePeople = personen.filter((person) => {
    if (generationFilter === "all") return true;
    const distance = ancestors.get(person.id);
    if (generationFilter === "ancestors") return distance !== undefined;
    return distance !== undefined && distance <= 2;
  });
  const roleFor = (id: string): TreeRole => {
    const distance = ancestors.get(id);
    if (distance === 0) return "self";
    if (distance === 1) return "parent";
    if (distance === 2) return "grandparent";
    return "other";
  };
  const onSelect = (person: TreePerson) => setSelected(person);
  const layoutKey = `${focusId}:${generationFilter}:${visiblePeople.map((person) => person.id).join(",")}`;

  if (personen.length === 0) {
    return <div className="rounded-xl border border-stone-200 bg-white p-10 text-center">
      <GitFork className="mx-auto text-teal" size={32} aria-hidden="true" />
      <p className="mt-3 font-medium text-stone-900">Hier gibt es noch keinen Stammbaum.</p>
      <Link href={`/${familienBereichId}/baum/neu`} className="mt-4 inline-flex rounded-lg bg-coral px-4 py-2 text-sm font-medium text-white">Erste Person hinzufügen</Link>
    </div>;
  }

  return <div className="space-y-5">
    <div className="flex flex-wrap items-end gap-3 rounded-xl border border-stone-200 bg-white p-4">
      <label className="grid gap-1 text-xs font-medium text-stone-500">Fokusperson
        <select value={focusId} onChange={(event) => setFocusId(event.target.value)} className="h-10 min-w-48 rounded-lg border border-stone-200 px-3 text-sm text-stone-900">
          {personen.map((person) => <option key={person.id} value={person.id}>{vollname(person.vorname, person.nachname)}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-xs font-medium text-stone-500">Generationen
        <select value={generationFilter} onChange={(event) => setGenerationFilter(event.target.value as typeof generationFilter)} className="h-10 min-w-40 rounded-lg border border-stone-200 px-3 text-sm text-stone-900">
          <option value="three">3 Generationen</option><option value="all">Alle</option><option value="ancestors">Vorfahren</option>
        </select>
      </label>
      <div className="ml-auto flex gap-1 rounded-lg bg-stone-100 p-1" aria-label="Ansicht">
        <button type="button" aria-pressed={view === "tree"} onClick={() => setView("tree")} className={cn("flex h-9 items-center gap-2 rounded-md px-3 text-sm", view === "tree" ? "bg-white text-teal shadow-sm" : "text-stone-500")}><GitFork size={16} aria-hidden="true" />Baum</button>
        <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")} className={cn("flex h-9 items-center gap-2 rounded-md px-3 text-sm", view === "list" ? "bg-white text-teal shadow-sm" : "text-stone-500")}><Archive size={16} aria-hidden="true" />Liste</button>
      </div>
    </div>

    {view === "list" ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {visiblePeople.map((person) => <button type="button" key={person.id} onClick={() => setSelected(person)} className="rounded-xl border border-stone-200 bg-white p-4 text-left transition hover:border-teal/40 hover:shadow-sm">
        <span className="font-medium text-stone-900">{vollname(person.vorname, person.nachname)}</span><span className="mt-1 block text-sm text-stone-500">{person.geburtsdatum ? `* ${formatDatum(person.geburtsdatum)}` : "Geburtsdatum nicht hinterlegt"}</span>
      </button>)}
    </div> : <div className="h-[72vh] min-h-[440px] max-h-[820px] overflow-hidden rounded-xl border border-stone-200 bg-[#fbfaf8]">
      <ReactFlowProvider>
        <FlowCanvas familienBereichId={familienBereichId} personen={visiblePeople} roleFor={roleFor} onSelect={onSelect} layoutKey={layoutKey} />
      </ReactFlowProvider>
    </div>}

    {selected && <div className="fixed inset-0 z-50 grid items-end bg-black/40 sm:items-center sm:justify-center sm:p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="person-title" className="w-full rounded-t-2xl bg-white p-6 shadow-xl sm:max-w-md sm:rounded-2xl">
        <div className="flex items-start justify-between gap-4"><div><p className="text-sm text-stone-500">{roleFor(selected.id) === "self" ? "Fokusperson" : roleFor(selected.id) === "parent" ? "Elternteil" : roleFor(selected.id) === "grandparent" ? "Großelternteil" : "Familienmitglied"}</p><h2 id="person-title" className="mt-1 text-xl font-semibold text-stone-900">{vollname(selected.vorname, selected.nachname)}</h2></div><button type="button" aria-label="Details schließen" onClick={() => setSelected(null)} className="rounded-full p-2 text-stone-500 hover:bg-stone-100"><X size={18} /></button></div>
        <dl className="mt-5 space-y-2 text-sm">
          {selected.geburtsdatum && <div className="flex justify-between gap-4"><dt className="text-stone-500">Geboren</dt><dd className="text-right text-stone-900">{formatDatum(selected.geburtsdatum)}</dd></div>}
          {selected.sterbedatum && <div className="flex justify-between gap-4"><dt className="text-stone-500">Verstorben</dt><dd className="text-right text-stone-900">{formatDatum(selected.sterbedatum)}</dd></div>}
          {selected.geburtsort && <div className="flex justify-between gap-4"><dt className="text-stone-500">Geburtsort</dt><dd className="text-right text-stone-900">{selected.geburtsort}</dd></div>}
          <div className="flex justify-between gap-4"><dt className="text-stone-500">Geschichten</dt><dd className="text-right text-stone-900">{selected.geschichtenCount}</dd></div>
        </dl>
        <Link href={`/${familienBereichId}/personen/${selected.id}`} className="mt-6 flex min-h-11 items-center justify-center rounded-lg border border-teal px-4 text-sm font-medium text-teal hover:bg-teal/5">Vollständiges Personenprofil</Link>
        <button type="button" onClick={() => setSelected(null)} className="mt-4 w-full rounded-lg bg-teal px-4 py-2.5 text-sm font-medium text-white">Schließen</button>
      </section>
    </div>}
  </div>;
}
