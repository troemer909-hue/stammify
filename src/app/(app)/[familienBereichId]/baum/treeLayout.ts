import dagre from "@dagrejs/dagre";

export interface TreePerson {
  id: string;
  vorname: string;
  nachname: string | null;
  lebt: boolean;
  geburtsdatum: string | null;
  sterbedatum: string | null;
  geburtsort: string | null;
  fotoUrl: string | null;
  geschichtenCount: number;
  createdAt: string;
  parentIds: string[];
  childIds: string[];
  partnerIds: string[];
}

export interface TreePosition {
  x: number;
  y: number;
  generation: number;
}

export const TREE_NODE_WIDTH = 236;
export const TREE_NODE_HEIGHT = 122;
const COUPLE_GAP = 32;

export function layoutTree(personen: TreePerson[]) {
  const graph = new dagre.graphlib.Graph();
  graph.setDefaultEdgeLabel(() => ({}));
  graph.setGraph({ rankdir: "TB", nodesep: 54, ranksep: 112, edgesep: 28, marginx: 40, marginy: 36, ranker: "network-simplex" });

  const ids = new Set(personen.map((person) => person.id));
  const parentById = new Map(personen.map((person) => [person.id, person.id]));
  const find = (id: string): string => {
    const parent = parentById.get(id) ?? id;
    if (parent === id) return id;
    const root = find(parent);
    parentById.set(id, root);
    return root;
  };
  const join = (first: string, second: string) => {
    const firstRoot = find(first);
    const secondRoot = find(second);
    if (firstRoot !== secondRoot) parentById.set(secondRoot, firstRoot);
  };
  for (const person of personen) {
    for (const partnerId of person.partnerIds) {
      if (ids.has(partnerId) && partnerId !== person.id) join(person.id, partnerId);
    }
  }

  const peopleByUnit = new Map<string, TreePerson[]>();
  for (const person of personen) {
    const root = find(person.id);
    const group = peopleByUnit.get(root) ?? [];
    group.push(person);
    peopleByUnit.set(root, group);
  }
  const unitIdByPerson = new Map<string, string>();
  const unitPeople = new Map<string, TreePerson[]>();
  for (const group of peopleByUnit.values()) {
    group.sort((a, b) => (a.nachname ?? "").localeCompare(b.nachname ?? "", "de") || a.vorname.localeCompare(b.vorname, "de") || a.id.localeCompare(b.id));
    const unitId = `family:${group.map(({ id }) => id).sort().join("|")}`;
    unitPeople.set(unitId, group);
    for (const person of group) unitIdByPerson.set(person.id, unitId);
    const width = group.length * TREE_NODE_WIDTH + (group.length - 1) * COUPLE_GAP;
    graph.setNode(unitId, { width, height: TREE_NODE_HEIGHT });
  }

  const parentEdges = new Set<string>();
  for (const child of personen) {
    for (const parentId of child.parentIds) {
      if (!ids.has(parentId)) continue;
      const source = unitIdByPerson.get(parentId);
      const target = unitIdByPerson.get(child.id);
      if (!source || !target || source === target) continue;
      const edgeId = `${source}:${target}`;
      if (parentEdges.has(edgeId)) continue;
      parentEdges.add(edgeId);
      graph.setEdge(source, target, { minlen: 1, weight: 3 });
    }
  }

  dagre.layout(graph);

  const positions = new Map<string, TreePosition>();
  for (const [unitId, group] of unitPeople) {
    const unit = graph.node(unitId);
    const totalWidth = group.length * TREE_NODE_WIDTH + (group.length - 1) * COUPLE_GAP;
    const startX = unit.x - totalWidth / 2;
    group.forEach((person, index) => {
      positions.set(person.id, {
        x: startX + index * (TREE_NODE_WIDTH + COUPLE_GAP),
        y: unit.y - TREE_NODE_HEIGHT / 2,
        generation: unit.rank ?? 0,
      });
    });
  }

  const graphSize = graph.graph();
  return {
    positions,
    width: Math.max(360, graphSize.width ?? 360),
    height: Math.max(280, graphSize.height ?? 280),
  };
}

export function ancestorDistances(personen: TreePerson[], focusId: string) {
  const byId = new Map(personen.map((person) => [person.id, person]));
  const distances = new Map<string, number>([[focusId, 0]]);
  const queue = [focusId];

  while (queue.length > 0) {
    const id = queue.shift()!;
    const distance = distances.get(id)!;
    const person = byId.get(id);
    if (!person) continue;
    for (const parentId of person.parentIds) {
      if (distances.has(parentId)) continue;
      distances.set(parentId, distance + 1);
      queue.push(parentId);
    }
  }
  return distances;
}
